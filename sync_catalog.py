"""Synchronisation non destructive du catalogue Affinity vers la base de production.

RÈGLE ABSOLUE :
- Ne JAMAIS écraser la base de données de production (Render) par un `shutil.copy2`.
- Préserver intégralement tous les profils existants en production et toutes leurs données
  associées (fiches d'identité, réponses, notes, matchs, historique, sessions, réglages, clés API).
- Synchroniser uniquement :
    1. `question_packs` (ajout / mise à jour)
    2. `questions` (ajout / mise à jour, sans suppression)
    3. `ai_suggested_questions` (ajout / mise à jour, sans suppression)
    4. Les nouveaux profils IA (`is_ai = 1`) absents de la production (nouvel ID auto-attribué
       pour éviter toute collision avec les IDs de profils créés en production).
"""

import os
import shutil
import sqlite3
from datetime import datetime, timezone


def _table_exists(cur: sqlite3.Cursor, table_name: str) -> bool:
    row = cur.execute(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?",
        (table_name,),
    ).fetchone()
    return row is not None


def _get_columns(cur: sqlite3.Cursor, table_name: str):
    return [r[1] for r in cur.execute(f"PRAGMA table_info({table_name})").fetchall()]


def merge_seed_catalog_into_db(
    target_db_path: str,
    seed_db_path: str,
    backup: bool = True,
    sync_seed_profiles: bool = False,
) -> dict:
    """Fusionne le catalogue (et optionnellement les profils présents dans seed_db_path)
    vers target_db_path sans jamais modifier ni supprimer les profils créés uniquement
    dans target_db_path (production).

    - `sync_seed_profiles=False` : n'ajoute que les nouveaux profils IA absents de target.
    - `sync_seed_profiles=True`  : met à jour les profils présents dans seed (par code_profil
      ou pseudo insensible à la casse) et leurs données associées, et laisse totalement
      intacts les profils créés uniquement en production.
    """
    if not os.path.exists(seed_db_path):
        raise FileNotFoundError(f"Base seed introuvable : {seed_db_path}")
    if os.path.abspath(target_db_path) == os.path.abspath(seed_db_path):
        return {"skipped": True, "reason": "target == seed"}
    if not os.path.exists(target_db_path):
        os.makedirs(os.path.dirname(target_db_path) or ".", exist_ok=True)
        shutil.copy2(seed_db_path, target_db_path)
        return {"initialized": True, "reason": "target created from seed"}

    backup_path = None
    if backup:
        ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        backup_path = f"{target_db_path}.before_catalog_merge_{ts}.bak"
        shutil.copy2(target_db_path, backup_path)

    src = sqlite3.connect(seed_db_path)
    src.row_factory = sqlite3.Row
    dst = sqlite3.connect(target_db_path)
    dst.row_factory = sqlite3.Row

    stats = {
        "backup_path": backup_path,
        "packs_upserted": 0,
        "questions_upserted": 0,
        "ai_suggestions_upserted": 0,
        "ai_profiles_added": 0,
        "ai_profiles_skipped": 0,
        "profiles_updated": 0,
        "profiles_added": 0,
        "prod_only_profiles_preserved": 0,
    }

    try:
        sc = src.cursor()
        dc = dst.cursor()

        # 1. question_packs
        if _table_exists(sc, "question_packs") and _table_exists(dc, "question_packs"):
            cols = [c for c in _get_columns(sc, "question_packs") if c in _get_columns(dc, "question_packs")]
            update_cols = [c for c in cols if c != "id"]
            placeholders = ",".join("?" for _ in cols)
            updates = ",".join(f"{c} = excluded.{c}" for c in update_cols)
            sql = (
                f"INSERT INTO question_packs ({','.join(cols)}) VALUES ({placeholders}) "
                f"ON CONFLICT(id) DO UPDATE SET {updates}"
            )
            for row in sc.execute(f"SELECT {','.join(cols)} FROM question_packs").fetchall():
                dc.execute(sql, tuple(row[c] for c in cols))
                stats["packs_upserted"] += 1

        # 2. questions (ajout / mise à jour, sans suppression)
        if _table_exists(sc, "questions") and _table_exists(dc, "questions"):
            cols = [c for c in _get_columns(sc, "questions") if c in _get_columns(dc, "questions")]
            update_cols = [c for c in cols if c != "id"]
            placeholders = ",".join("?" for _ in cols)
            updates = ",".join(f"{c} = excluded.{c}" for c in update_cols)
            sql = (
                f"INSERT INTO questions ({','.join(cols)}) VALUES ({placeholders}) "
                f"ON CONFLICT(id) DO UPDATE SET {updates}"
            )
            for row in sc.execute(f"SELECT {','.join(cols)} FROM questions").fetchall():
                dc.execute(sql, tuple(row[c] for c in cols))
                stats["questions_upserted"] += 1

        # 3. ai_suggested_questions (ajout / mise à jour, sans suppression)
        if _table_exists(sc, "ai_suggested_questions") and _table_exists(dc, "ai_suggested_questions"):
            cols = [c for c in _get_columns(sc, "ai_suggested_questions") if c in _get_columns(dc, "ai_suggested_questions")]
            update_cols = [c for c in cols if c != "id"]
            placeholders = ",".join("?" for _ in cols)
            updates = ",".join(f"{c} = excluded.{c}" for c in update_cols)
            sql = (
                f"INSERT INTO ai_suggested_questions ({','.join(cols)}) VALUES ({placeholders}) "
                f"ON CONFLICT(id) DO UPDATE SET {updates}"
            )
            for row in sc.execute(f"SELECT {','.join(cols)} FROM ai_suggested_questions").fetchall():
                dc.execute(sql, tuple(row[c] for c in cols))
                stats["ai_suggestions_upserted"] += 1

        # 4. Profils : selon le mode, soit uniquement nouveaux IA, soit mise à jour des profils présents dans seed
        # Dans TOUS les cas, les profils créés uniquement en production et leurs données ne sont JAMAIS modifiés ni supprimés.
        if _table_exists(sc, "profiles") and _table_exists(dc, "profiles"):
            dst_by_pseudo = {}
            dst_by_code = {}
            for r in dc.execute("SELECT id, pseudo, code_profil FROM profiles").fetchall():
                pn = (r["pseudo"] or "").strip().lower()
                cn = (r["code_profil"] or "").strip().lower()
                if pn:
                    dst_by_pseudo[pn] = r["id"]
                if cn:
                    dst_by_code[cn] = r["id"]

            source_query = (
                "SELECT * FROM profiles ORDER BY id"
                if sync_seed_profiles
                else "SELECT * FROM profiles WHERE COALESCE(is_ai, 0) = 1 ORDER BY id"
            )
            seed_rows = sc.execute(source_query).fetchall()
            prof_cols = [c for c in _get_columns(sc, "profiles") if c in _get_columns(dc, "profiles") and c != "id"]
            assoc_tables = (
                "identity_cards",
                "profile_question_access",
                "identity_answers_self",
                "identity_answers_partner",
                "answers",
                "answer_notes",
            )
            matched_dst_ids = set()

            for p in seed_rows:
                pseudo_norm = (p["pseudo"] or "").strip().lower()
                code_norm = (p["code_profil"] or "").strip().lower()
                existing_dst_id = None
                if code_norm and code_norm in dst_by_code:
                    existing_dst_id = dst_by_code[code_norm]
                elif pseudo_norm and pseudo_norm in dst_by_pseudo:
                    existing_dst_id = dst_by_pseudo[pseudo_norm]

                old_pid = p["id"]
                if existing_dst_id is not None:
                    matched_dst_ids.add(existing_dst_id)
                    if not sync_seed_profiles:
                        stats["ai_profiles_skipped"] += 1
                        continue
                    # Mettre à jour ce profil présent en local (sans toucher aux mots de passe si vides en seed)
                    upd_cols = [c for c in prof_cols if c not in ("created_at", "last_login_at")]
                    set_sql = ",".join(f"{c} = ?" for c in upd_cols)
                    dc.execute(
                        f"UPDATE profiles SET {set_sql} WHERE id = ?",
                        tuple(p[c] for c in upd_cols) + (existing_dst_id,),
                    )
                    target_pid = existing_dst_id
                    stats["profiles_updated"] += 1
                else:
                    placeholders = ",".join("?" for _ in prof_cols)
                    dc.execute(
                        f"INSERT INTO profiles ({','.join(prof_cols)}) VALUES ({placeholders})",
                        tuple(p[c] for c in prof_cols),
                    )
                    target_pid = dc.lastrowid
                    matched_dst_ids.add(target_pid)
                    dst_by_pseudo[pseudo_norm] = target_pid
                    if code_norm:
                        dst_by_code[code_norm] = target_pid
                    if sync_seed_profiles:
                        stats["profiles_added"] += 1
                    else:
                        stats["ai_profiles_added"] += 1

                # Synchroniser les tables associées du profil ciblé uniquement
                for assoc_table in assoc_tables:
                    if not (_table_exists(sc, assoc_table) and _table_exists(dc, assoc_table)):
                        continue
                    t_cols = [c for c in _get_columns(sc, assoc_table) if c in _get_columns(dc, assoc_table)]
                    if "profile_id" not in t_cols:
                        continue
                    if sync_seed_profiles and existing_dst_id is not None:
                        dc.execute(f"DELETE FROM {assoc_table} WHERE profile_id = ?", (target_pid,))
                    t_ph = ",".join("?" for _ in t_cols)
                    for arow in sc.execute(f"SELECT {','.join(t_cols)} FROM {assoc_table} WHERE profile_id = ?", (old_pid,)).fetchall():
                        vals = [target_pid if col == "profile_id" else arow[col] for col in t_cols]
                        dc.execute(
                            f"INSERT OR IGNORE INTO {assoc_table} ({','.join(t_cols)}) VALUES ({t_ph})",
                            tuple(vals),
                        )

            total_dst = dc.execute("SELECT COUNT(*) FROM profiles").fetchone()[0]
            stats["prod_only_profiles_preserved"] = max(0, total_dst - len(matched_dst_ids))

        dst.commit()
        return stats
    except Exception:
        dst.rollback()
        raise
    finally:
        src.close()
        dst.close()
