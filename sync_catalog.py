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


def merge_seed_catalog_into_db(target_db_path: str, seed_db_path: str, backup: bool = True) -> dict:
    """Fusionne le catalogue (et les nouveaux profils IA uniquement) de seed_db_path vers target_db_path
    sans jamais écraser ni supprimer les profils ou données de production.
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

        # 4. Nouveaux profils IA (is_ai = 1) uniquement — jamais d'écrasement ni de suppression !
        if _table_exists(sc, "profiles") and _table_exists(dc, "profiles"):
            existing_pseudos = {
                (r[0] or "").strip().lower()
                for r in dc.execute("SELECT pseudo FROM profiles").fetchall()
            }
            existing_codes = {
                (r[0] or "").strip().lower()
                for r in dc.execute("SELECT code_profil FROM profiles WHERE code_profil IS NOT NULL AND TRIM(code_profil) != ''").fetchall()
            }

            ai_rows = sc.execute("SELECT * FROM profiles WHERE COALESCE(is_ai, 0) = 1 ORDER BY id").fetchall()
            prof_cols = [c for c in _get_columns(sc, "profiles") if c in _get_columns(dc, "profiles") and c != "id"]

            for p in ai_rows:
                pseudo_norm = (p["pseudo"] or "").strip().lower()
                code_norm = (p["code_profil"] or "").strip().lower()
                if pseudo_norm in existing_pseudos or (code_norm and code_norm in existing_codes):
                    stats["ai_profiles_skipped"] += 1
                    continue

                old_pid = p["id"]
                placeholders = ",".join("?" for _ in prof_cols)
                dc.execute(
                    f"INSERT INTO profiles ({','.join(prof_cols)}) VALUES ({placeholders})",
                    tuple(p[c] for c in prof_cols),
                )
                new_pid = dc.lastrowid
                existing_pseudos.add(pseudo_norm)
                if code_norm:
                    existing_codes.add(code_norm)

                # Copier les tables associées au nouvel ID IA (si présentes)
                for assoc_table in (
                    "identity_cards",
                    "profile_question_access",
                    "identity_answers_self",
                    "identity_answers_partner",
                    "answers",
                    "answer_notes",
                ):
                    if not (_table_exists(sc, assoc_table) and _table_exists(dc, assoc_table)):
                        continue
                    t_cols = [c for c in _get_columns(sc, assoc_table) if c in _get_columns(dc, assoc_table)]
                    if "profile_id" not in t_cols:
                        continue
                    t_ph = ",".join("?" for _ in t_cols)
                    for arow in sc.execute(f"SELECT {','.join(t_cols)} FROM {assoc_table} WHERE profile_id = ?", (old_pid,)).fetchall():
                        vals = [new_pid if col == "profile_id" else arow[col] for col in t_cols]
                        dc.execute(
                            f"INSERT OR IGNORE INTO {assoc_table} ({','.join(t_cols)}) VALUES ({t_ph})",
                            tuple(vals),
                        )

                stats["ai_profiles_added"] += 1

        dst.commit()
        return stats
    except Exception:
        dst.rollback()
        raise
    finally:
        src.close()
        dst.close()
