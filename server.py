import http.server
import socketserver
import json
import sqlite3
import os
import sys
import urllib.parse
import urllib.request
import urllib.error
import re
import unicodedata
import math
import hashlib
import secrets
import smtplib
import time
from email.message import EmailMessage
import shutil
import subprocess
import threading
import tempfile
import base64
from datetime import datetime, timedelta, timezone

# Sécurisation des flux sous Windows avec pythonw (évite les crashs si stdout/stderr sont None)
if sys.stdout is None:
    try:
        sys.stdout = open(os.devnull, "w", encoding="utf-8")
    except Exception:
        pass
if sys.stderr is None:
    try:
        sys.stderr = open(os.devnull, "w", encoding="utf-8")
    except Exception:
        pass

PORT = int(os.environ.get("PORT", 8765))
APP_ENV = os.environ.get("APP_ENV", "local").strip().lower() or "local"
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "frontend")
SEED_DB_PATH = os.path.join(BASE_DIR, "affinity.db")

# Détection automatique du Disque Persistant (Render ou personnalisé)
# 1. Variable d'environnement explicite AFFINITY_DB_PATH
# 2. Variable d'environnement AFFINITY_DATA_DIR ou DATA_DIR
# 3. Points de montage Render standards (/var/data ou /data)
DATA_DIR = os.environ.get("AFFINITY_DATA_DIR") or os.environ.get("DATA_DIR")
if not DATA_DIR:
    if os.path.isdir("/var/data"):
        DATA_DIR = "/var/data"
    elif os.path.isdir("/data"):
        DATA_DIR = "/data"

if os.environ.get("AFFINITY_DB_PATH"):
    DB_PATH = os.environ.get("AFFINITY_DB_PATH")
elif DATA_DIR:
    try:
        os.makedirs(DATA_DIR, exist_ok=True)
    except Exception:
        pass
    DB_PATH = os.path.join(DATA_DIR, "affinity.db")
else:
    DB_PATH = SEED_DB_PATH

# Si un disque persistant externe est configuré et que la base n'existe pas encore,
# on initialise automatiquement en copiant la base de référence du dépôt
if DB_PATH != SEED_DB_PATH and not os.path.exists(DB_PATH) and os.path.exists(SEED_DB_PATH):
    try:
        shutil.copy2(SEED_DB_PATH, DB_PATH)
        print(f"[PERSISTENCE] Disque persistant initialisé avec succès : base copiée vers {DB_PATH}")
    except Exception as err:
        print(f"[PERSISTENCE] Attention lors de l'initialisation du disque persistant : {err}")

# Synchronisation ponctuelle et idempotente de l'environnement TEST (Render) avec la base locale
if APP_ENV == "test" and DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _test_sync_marker = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261215_v1.done")
    if not os.path.exists(_test_sync_marker):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261215_v1.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_test_sync_marker, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE TEST] Base de test synchronisée avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE TEST] Erreur lors de la synchronisation de la base de test : {err}")

# Synchronisation ponctuelle et idempotente du disque persistant (Render) avec la base locale de référence
# Un fichier marqueur garantit une seule exécution, avec sauvegarde préalable de l'ancienne base.
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261220_v1.done")
    if not os.path.exists(_prod_sync_marker):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261220_v1.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_prod_sync_marker, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE SYNC] Disque persistant mis à jour avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE SYNC] Erreur lors de la synchronisation du disque persistant : {err}")

# Synchronisation ponctuelle et idempotente du disque persistant (Render) avec la base locale de référence (v2 : 22/12/2026)
# Un fichier marqueur garantit une seule exécution, avec sauvegarde préalable de l'ancienne base.
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v2 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261222_v2.done")
    if not os.path.exists(_prod_sync_marker_v2):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261222_v2.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_prod_sync_marker_v2, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE SYNC v2] Disque persistant mis à jour avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE SYNC v2] Erreur lors de la synchronisation du disque persistant : {err}")

# Synchronisation ponctuelle et idempotente du disque persistant (Render) avec la base locale de référence (v3 : 23/12/2026, sans clés API)
# Un fichier marqueur garantit une seule exécution, avec sauvegarde préalable de l'ancienne base.
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v3 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261223_v3.done")
    if not os.path.exists(_prod_sync_marker_v3):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261223_v3.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_prod_sync_marker_v3, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE SYNC v3] Disque persistant mis à jour avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE SYNC v3] Erreur lors de la synchronisation du disque persistant : {err}")

# Synchronisation ponctuelle et idempotente du disque persistant (Render) avec la base locale de référence (v4 : 26/12/2026, sans clés API)
# Un fichier marqueur garantit une seule exécution, avec sauvegarde préalable de l'ancienne base.
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v4 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261226_v4.done")
    if not os.path.exists(_prod_sync_marker_v4):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261226_v4.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_prod_sync_marker_v4, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE SYNC v4] Disque persistant mis à jour avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE SYNC v4] Erreur lors de la synchronisation du disque persistant : {err}")

# Synchronisation ponctuelle et idempotente du disque persistant (Render) avec la base locale de référence (v5 : 26/12/2026, sans clés API)
# Un fichier marqueur garantit une seule exécution, avec sauvegarde préalable de l'ancienne base.
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v5 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261226_v5.done")
    if not os.path.exists(_prod_sync_marker_v5):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261226_v5.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_prod_sync_marker_v5, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE SYNC v5] Disque persistant mis à jour avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE SYNC v5] Erreur lors de la synchronisation du disque persistant : {err}")

# Synchronisation ponctuelle et idempotente du disque persistant (Render) avec la base locale de référence (v6 : 26/12/2026, sans clés API)
# Un fichier marqueur garantit une seule exécution, avec sauvegarde préalable de l'ancienne base.
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v6 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261226_v6.done")
    if not os.path.exists(_prod_sync_marker_v6):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261226_v6.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_prod_sync_marker_v6, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE SYNC v6] Disque persistant mis à jour avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE SYNC v6] Erreur lors de la synchronisation du disque persistant : {err}")

def send_reset_email_smtp(to_email: str, pseudo: str, reset_code: str):
    """Envoie le code de réinitialisation par e-mail via SMTP (variables d'env SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, SMTP_FROM).
    Retourne (ok: bool, error_msg: str | None).
    """
    smtp_host = (os.environ.get("SMTP_HOST") or "").strip()
    smtp_user = (os.environ.get("SMTP_USER") or "").strip()
    smtp_password = (os.environ.get("SMTP_PASSWORD") or "").strip()
    smtp_from = (os.environ.get("SMTP_FROM") or smtp_user or "no-reply@affinity30.fr").strip()
    try:
        smtp_port = int((os.environ.get("SMTP_PORT") or "587").strip())
    except ValueError:
        smtp_port = 587

    if not smtp_host:
        return False, "SMTP_NOT_CONFIGURED"

    msg = EmailMessage()
    msg["Subject"] = "Affinity — Votre code de réinitialisation de mot de passe"
    msg["From"] = smtp_from
    msg["To"] = to_email
    body = (
        f"Bonjour {pseudo},\n\n"
        f"Voici votre code de réinitialisation de mot de passe Affinity :\n\n"
        f"    {reset_code}\n\n"
        f"Ce code est valable 15 minutes.\n"
        f"Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet e-mail.\n\n"
        f"— L'équipe Affinity"
    )
    msg.set_content(body)

    try:
        if smtp_port == 465:
            with smtplib.SMTP_SSL(smtp_host, smtp_port, timeout=12) as server:
                if smtp_user and smtp_password:
                    server.login(smtp_user, smtp_password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(smtp_host, smtp_port, timeout=12) as server:
                server.ehlo()
                try:
                    server.starttls()
                    server.ehlo()
                except Exception:
                    pass
                if smtp_user and smtp_password:
                    server.login(smtp_user, smtp_password)
                server.send_message(msg)
        return True, None
    except Exception as exc:
        print(f"[SMTP] Échec envoi code de réinitialisation : {exc}")
        return False, str(exc)


# Synchronisation ponctuelle et idempotente du disque persistant (Render) avec la base locale de référence (v7 : 27/12/2026, sans clés API)
# Un fichier marqueur garantit une seule exécution, avec sauvegarde préalable de l'ancienne base.
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v7 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261227_v7.done")
    if not os.path.exists(_prod_sync_marker_v7):
        try:
            if os.path.exists(DB_PATH):
                shutil.copy2(DB_PATH, DB_PATH + ".before_sync_20261227_v7.bak")
            shutil.copy2(SEED_DB_PATH, DB_PATH)
            with open(_prod_sync_marker_v7, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat())
            print(f"[PERSISTENCE SYNC v7] Disque persistant mis à jour avec la base du dépôt ({DB_PATH})")
        except Exception as err:
            print(f"[PERSISTENCE SYNC v7] Erreur lors de la synchronisation du disque persistant : {err}")

# Synchronisation NON DESTRUCTIVE du disque persistant (Render) via sync_catalog.py (v8 : 30/12/2026)
# - Met à jour : question_packs, questions, ai_suggested_questions et les profils présents en local
#   (et leurs données associées) par correspondance code_profil / pseudo insensible à la casse.
# - Ne modifie ni ne supprime JAMAIS les profils créés uniquement en production.
# - Ne touche JAMAIS à app_settings (clés API).
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v8 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261230_v8_merge.done")
    if not os.path.exists(_prod_sync_marker_v8):
        try:
            from sync_catalog import merge_seed_catalog_into_db
            _merge_stats = merge_seed_catalog_into_db(
                target_db_path=DB_PATH,
                seed_db_path=SEED_DB_PATH,
                backup=True,
                sync_seed_profiles=True,
            )
            with open(_prod_sync_marker_v8, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat() + "\n" + json.dumps(_merge_stats, ensure_ascii=False))
            print(f"[PERSISTENCE MERGE v8] Fusion non destructive terminée : {_merge_stats}")
        except Exception as err:
            print(f"[PERSISTENCE MERGE v8] Erreur lors de la fusion non destructive : {err}")

# Synchronisation NON DESTRUCTIVE du disque persistant (Render) via sync_catalog.py (v9 : 31/12/2026)
# - Met à jour : question_packs, questions (dont #1001705, #40109, #1001657), ai_suggested_questions
#   et les profils présents en local (et leurs données associées).
# - Retire les 3 questions doublons supprimées localement (#30103, #30104, #1001783) et leurs réponses associées.
# - Ne modifie ni ne supprime JAMAIS les profils créés uniquement en production.
# - Ne touche JAMAIS à app_settings (clés API).
if DB_PATH != SEED_DB_PATH and os.path.exists(SEED_DB_PATH):
    _prod_sync_marker_v9 = os.path.join(os.path.dirname(DB_PATH), ".seed_sync_20261231_v9_merge.done")
    if not os.path.exists(_prod_sync_marker_v9):
        try:
            from sync_catalog import merge_seed_catalog_into_db
            _merge_stats_v9 = merge_seed_catalog_into_db(
                target_db_path=DB_PATH,
                seed_db_path=SEED_DB_PATH,
                backup=True,
                sync_seed_profiles=True,
            )
            # Retrait ciblé des 3 questions doublons supprimées en local
            _dup_qids = (30103, 30104, 1001783)
            _conn_v9 = sqlite3.connect(DB_PATH)
            _c_v9 = _conn_v9.cursor()
            _ph = ",".join(["?"] * len(_dup_qids))
            _deleted_counts = {}
            for _tbl in ("answers", "answer_notes"):
                _c_v9.execute("SELECT name FROM sqlite_master WHERE type='table' AND name=?", (_tbl,))
                if _c_v9.fetchone():
                    _c_v9.execute(f"DELETE FROM {_tbl} WHERE question_id IN ({_ph})", _dup_qids)
                    _deleted_counts[_tbl] = _c_v9.rowcount
            _c_v9.execute(f"DELETE FROM questions WHERE id IN ({_ph})", _dup_qids)
            _deleted_counts["questions"] = _c_v9.rowcount
            _conn_v9.commit()
            _conn_v9.close()
            _merge_stats_v9["duplicates_removed"] = _deleted_counts
            with open(_prod_sync_marker_v9, "w", encoding="utf-8") as _mf:
                _mf.write(datetime.now(timezone.utc).isoformat() + "\n" + json.dumps(_merge_stats_v9, ensure_ascii=False))
            print(f"[PERSISTENCE MERGE v9] Fusion non destructive terminée : {_merge_stats_v9}")
        except Exception as err:
            print(f"[PERSISTENCE MERGE v9] Erreur lors de la fusion non destructive : {err}")

print(f"[DATABASE] Chemin de base actif : {DB_PATH}")

CITY_COORDINATES = {
    "paris": (48.8566, 2.3522),
    "lyon": (45.7640, 4.8357),
    "marseille": (43.2965, 5.3698),
    "toulouse": (43.6047, 1.4442),
    "nice": (43.7102, 7.2620),
    "nantes": (47.2184, -1.5536),
    "strasbourg": (48.5734, 7.7521),
    "montpellier": (43.6108, 3.8767),
    "bordeaux": (44.8378, -0.5792),
    "lille": (50.6292, 3.0573),
    "rennes": (48.1173, -1.6778),
    "reims": (49.2583, 4.0317),
    "toulon": (43.1242, 5.9280),
    "saint-etienne": (45.4397, 4.3872),
    "le havre": (49.4944, 0.1079),
    "grenoble": (45.1885, 5.7245),
    "dijon": (47.3220, 5.0415),
    "angers": (47.4784, -0.5632),
    "villeurbanne": (45.7719, 4.8902),
    "nimes": (43.8367, 4.3601),
    "clermont-ferrand": (45.7772, 3.0870),
    "aix-en-provence": (43.5297, 5.4474),
    "brest": (48.3904, -4.4861),
    "tours": (47.3941, 0.6848),
    "amiens": (49.8941, 2.2957),
    "annecy": (45.8992, 6.1294),
    "metz": (49.1193, 6.1757),
    "besancon": (47.2378, 6.0241),
    "perpignan": (42.6887, 2.8948),
    "orleans": (47.9029, 1.9093),
    "caen": (49.1829, -0.3707),
    "mulhouse": (47.7508, 7.3359),
    "rouen": (49.4432, 1.0999),
    "nancy": (48.6921, 6.1844),
    "avignon": (43.9493, 4.8055),
    "poitiers": (46.5802, 0.3404),
    "la rochelle": (46.1603, -1.1511),
    "pau": (43.2951, -0.3708),
    "calais": (50.9513, 1.8587),
    "cannes": (43.5528, 7.0174),
    "antibes": (43.5804, 7.1251),
    "valence": (44.9333, 4.8917),
    "bruxelles": (50.8503, 4.3517),
    "geneve": (46.2044, 6.1432),
    "lausanne": (46.5197, 6.6323),
    "luxembourg": (49.6116, 6.1319),
    "monaco": (43.7384, 7.4246)
}

def calculate_distance_km(city1, city2):
    if not city1 or not city2:
        return None
    c1 = city1.strip().lower()
    c2 = city2.strip().lower()
    if c1 == c2:
        return 0
    
    coord1 = None
    coord2 = None
    for name, pos in CITY_COORDINATES.items():
        if name in c1 or c1 in name:
            coord1 = pos
            break
    for name, pos in CITY_COORDINATES.items():
        if name in c2 or c2 in name:
            coord2 = pos
            break
            
    if not coord1 or not coord2:
        # Fallback estimation déterministe
        return (abs(hash(c1) - hash(c2)) % 420) + 60

    lat1, lon1 = math.radians(coord1[0]), math.radians(coord1[1])
    lat2, lon2 = math.radians(coord2[0]), math.radians(coord2[1])

    dlat = lat2 - lat1
    dlon = lon2 - lon1
    a = math.sin(dlat / 2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2)**2
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return int(round(6371 * c))

ALLOWED_COUNTRIES = ["France", "UE", "Hors UE"]

CHOIX_RECHERCHE = [
    "Échanges et Amitié",
    "Recherche d’un(e) partenaire",
    "Recherche d'un(e) partenaire",
    "Plus si affinité",
    "Je ne sais pas vraiment"
]

CHOIX_SITUATION_FAMILLE = [
    "Célibataire",
    "En couple",
    "Marié(e)",
    "Pacsé(e)",
    "Séparé(e)",
    "Divorcé(e)",
    "Veuf / Veuve",
    "Compliqué",
    "Autre",
    "Non renseigné"
]

IDENTITY_QUESTIONS_CONFIG = {
    "Stature & Taille (cm)": {
        "mode": "numeric", "unit": "cm", "min": 100, "max": 230, "step": 1,
        "default_min": 150, "default_max": 190, "label": "Taille en centimètres"
    },
    "Taille": {
        "mode": "numeric", "unit": "cm", "min": 100, "max": 230, "step": 1,
        "default_min": 150, "default_max": 190, "label": "Taille en centimètres"
    },
    "Corpulence & Poids de forme": {
        "mode": "numeric", "unit": "kg", "min": 35, "max": 200, "step": 1,
        "default_min": 50, "default_max": 90, "label": "Poids de forme"
    },
    "Poids": {
        "mode": "numeric", "unit": "kg", "min": 35, "max": 200, "step": 1,
        "default_min": 50, "default_max": 90, "label": "Poids de forme"
    },
    "Silhouette & Corpulence": {
        "mode": "select", "options": [
            "Mince / Fine", "Athlétique / Sportive", "Élancée", "Normale / Équilibrée",
            "Enrobée / Ronde", "Musclée", "Forte / Corpulente"
        ], "label": "Silhouette et corpulence générale"
    },
    "Silhouette": {
        "mode": "select", "options": [
            "Mince / Fine", "Athlétique / Sportive", "Élancée", "Normale / Équilibrée",
            "Enrobée / Ronde", "Musclée", "Forte / Corpulente"
        ], "label": "Silhouette et corpulence générale"
    },
    "Tour de poitrine": {
        "mode": "numeric", "unit": "cm", "min": 50, "max": 160, "step": 1,
        "default_min": 75, "default_max": 110, "label": "Tour de poitrine"
    },
    "Tour de taille": {
        "mode": "numeric", "unit": "cm", "min": 40, "max": 150, "step": 1,
        "default_min": 60, "default_max": 95, "label": "Tour de taille"
    },
    "Tour de hanches": {
        "mode": "numeric", "unit": "cm", "min": 50, "max": 160, "step": 1,
        "default_min": 75, "default_max": 115, "label": "Tour de hanches"
    },
    "Pointure de chaussures": {
        "mode": "numeric", "unit": "", "min": 32, "max": 50, "step": 0.5,
        "default_min": 36, "default_max": 44, "label": "Pointure de chaussures"
    },
    "Pointure": {
        "mode": "numeric", "unit": "", "min": 32, "max": 50, "step": 0.5,
        "default_min": 36, "default_max": 44, "label": "Pointure de chaussures"
    },
    "Couleur des yeux": {
        "mode": "select", "options": [
            "Bleus", "Verts", "Marrons", "Noirs", "Noisette", "Gris", "Vairons"
        ], "label": "Couleur naturelle des yeux"
    },
    "Couleur des cheveux": {
        "mode": "select", "options": [
            "Bruns", "Noirs", "Châtains", "Blonds", "Roux",
            "Gris / Poivre et sel", "Blancs", "Chauve / Rasé", "Colorés / Fantaisie"
        ], "label": "Couleur dominante des cheveux"
    },
    "Longueur des cheveux": {
        "mode": "select", "options": [
            "Très courts / Rasés", "Courts", "Mi-longs", "Longs", "Très longs"
        ], "label": "Longueur de la chevelure"
    },
    "Style vestimentaire & Allure": {
        "mode": "select", "options": [
            "Décontracté / Casual", "Élégant / Soigné", "Chic / Habillé", "Sportswear / Athlétique",
            "Urbain / Streetwear", "Bohème / Romantique", "Classique / Intemporel", "Rock / Alternatif",
            "Minimaliste", "Autre / Éclectique"
        ], "label": "Style vestimentaire et allure"
    },
    "Style vestimentaire": {
        "mode": "select", "options": [
            "Décontracté / Casual", "Élégant / Soigné", "Chic / Habillé", "Sportswear / Athlétique",
            "Urbain / Streetwear", "Bohème / Romantique", "Classique / Intemporel", "Rock / Alternatif",
            "Minimaliste", "Autre / Éclectique"
        ], "label": "Style vestimentaire et allure"
    },
    "Origines culturelles & géographiques": {
        "mode": "select", "options": [
            "Caucasien(ne) / Européen(ne)", "Méditerranéen(ne)", "Maghrébin(ne) / Nord-Africain(ne)",
            "Africain(ne) / Subsaharien(ne)", "Asiatique (Est-Asiatique)", "Sud-Asiatique / Indien(ne)",
            "Proche & Moyen-Orient", "Latino-Américain(ne) / Hispanique", "Métis(se) / Multiculturel(le)", "Autre"
        ], "label": "Origines culturelles et géographiques"
    },
    "Origines culturelles": {
        "mode": "select", "options": [
            "Caucasien(ne) / Européen(ne)", "Méditerranéen(ne)", "Maghrébin(ne) / Nord-Africain(ne)",
            "Africain(ne) / Subsaharien(ne)", "Asiatique (Est-Asiatique)", "Sud-Asiatique / Indien(ne)",
            "Proche & Moyen-Orient", "Latino-Américain(ne) / Hispanique", "Métis(se) / Multiculturel(le)", "Autre"
        ], "label": "Origines culturelles et géographiques"
    },
    "Rythme de vie": {
        "mode": "select", "options": [
            "Matinal(e) & Lève-tôt", "Nocturne / Couche-tard", "Dynamique & Très actif",
            "Calme, Posé & Régulier", "Casanier & Tranquille", "Spontané & Imprévisible"
        ], "label": "Rythme de vie au quotidien"
    },
    "Cadre de vie": {
        "mode": "select", "options": [
            "Grande métropole animée", "Ville moyenne à taille humaine", "Bord de mer / Littoral",
            "Campagne & Pleine nature", "Montagne"
        ], "label": "Cadre de vie privilégié"
    }
}

FRENCH_DEPARTMENTS = {
    "01": "Ain", "02": "Aisne", "03": "Allier", "04": "Alpes-de-Haute-Provence", "05": "Hautes-Alpes",
    "06": "Alpes-Maritimes", "07": "Ardèche", "08": "Ardennes", "09": "Ariège", "10": "Aube",
    "11": "Aude", "12": "Aveyron", "13": "Bouches-du-Rhône", "14": "Calvados", "15": "Cantal",
    "16": "Charente", "17": "Charente-Maritime", "18": "Cher", "19": "Corrèze", "2A": "Corse-du-Sud",
    "2B": "Haute-Corse", "21": "Côte-d'Or", "22": "Côtes-d'Armor", "23": "Creuse", "24": "Dordogne",
    "25": "Doubs", "26": "Drôme", "27": "Eure", "28": "Eure-et-Loir", "29": "Finistère",
    "30": "Gard", "31": "Haute-Garonne", "32": "Gers", "33": "Gironde", "34": "Hérault",
    "35": "Ille-et-Vilaine", "36": "Indre", "37": "Indre-et-Loire", "38": "Isère", "39": "Jura",
    "40": "Landes", "41": "Loir-et-Cher", "42": "Loire", "43": "Haute-Loire", "44": "Loire-Atlantique",
    "45": "Loiret", "46": "Lot", "47": "Lot-et-Garonne", "48": "Lozère", "49": "Maine-et-Loire",
    "50": "Manche", "51": "Marne", "52": "Haute-Marne", "53": "Mayenne", "54": "Meurthe-et-Moselle",
    "55": "Meuse", "56": "Morbihan", "57": "Moselle", "58": "Nièvre", "59": "Nord",
    "60": "Oise", "61": "Orne", "62": "Pas-de-Calais", "63": "Puy-de-Dôme", "64": "Pyrénées-Atlantiques",
    "65": "Hautes-Pyrénées", "66": "Pyrénées-Orientales", "67": "Bas-Rhin", "68": "Haut-Rhin", "69": "Rhône",
    "70": "Haute-Saône", "71": "Saône-et-Loire", "72": "Sarthe", "73": "Savoie", "74": "Haute-Savoie",
    "75": "Paris", "76": "Seine-Maritime", "77": "Seine-et-Marne", "78": "Yvelines", "79": "Deux-Sèvres",
    "80": "Somme", "81": "Tarn", "82": "Tarn-et-Garonne", "83": "Var", "84": "Vaucluse",
    "85": "Vendée", "86": "Vienne", "87": "Haute-Vienne", "88": "Vosges", "89": "Yonne",
    "90": "Territoire de Belfort", "91": "Essonne", "92": "Hauts-de-Seine", "93": "Seine-Saint-Denis", "94": "Val-de-Marne",
    "95": "Val-d'Oise", "971": "Guadeloupe", "972": "Martinique", "973": "Guyane", "974": "La Réunion", "976": "Mayotte"
}

FRENCH_CITIES_DEPTS = {
    "paris": "75", "marseille": "13", "lyon": "69", "toulouse": "31", "nice": "06",
    "nantes": "44", "montpellier": "34", "strasbourg": "67", "bordeaux": "33", "lille": "59",
    "rennes": "35", "reims": "51", "toulon": "83", "saint-etienne": "42", "le havre": "76",
    "grenoble": "38", "dijon": "21", "angers": "49", "nimes": "30", "villeurbanne": "69",
    "clermont-ferrand": "63", "le mans": "72", "aix-en-provence": "13", "brest": "29", "tours": "37",
    "amiens": "80", "limoges": "87", "annecy": "74", "perpignan": "66", "boulogne-billancourt": "92",
    "metz": "57", "besancon": "25", "orleans": "45", "saint-denis": "93", "argenteuil": "95",
    "rouen": "76", "montreuil": "93", "mulhouse": "68", "caen": "14", "nancy": "54",
    "tourcoing": "59", "roubaix": "59", "nanterre": "92", "vitry-sur-seine": "94", "creteil": "94",
    "avignon": "84", "poitiers": "86", "courbevoie": "92", "versailles": "78", "colombes": "92",
    "asnieres-sur-seine": "92", "aulnay-sous-bois": "93", "saint-maur-des-fosses": "94", "rueil-malmaison": "92",
    "champigny-sur-marne": "94", "aubervilliers": "93", "antibes": "06", "la rochelle": "17", "cannes": "06",
    "calais": "62", "saint-nazaire": "44", "colmar": "68", "dunkerque": "59", "bourges": "18",
    "valence": "26", "quimper": "29", "ajaccio": "2A", "bastia": "2B", "cayenne": "973",
    "fort-de-france": "972", "saint-denis-de-la-reunion": "974", "mamoudzou": "976",
    "neuilly-sur-seine": "92", "levallois-perret": "92", "issy-les-moulineaux": "92", "antony": "92",
    "clichy": "92", "pantin": "93", "bobigny": "93", "bondy": "93", "fontenay-sous-bois": "94",
    "ivry-sur-seine": "94", "villejuif": "94", "maisons-alfort": "94", "cergy": "95", "sarcelles": "95",
    "evry": "91", "corbeil-essonnes": "91", "massy": "91", "meaux": "77", "cheles": "77", "melun": "77",
    "pau": "64", "bayonne": "64", "tarbes": "65", "montauban": "82", "albi": "81", "rodez": "12",
    "carcassonne": "11", "narbonne": "11", "beziers": "34", "sete": "34", "arles": "13",
    "hyeres": "83", "frejus": "83", "grasse": "06", "cagnes-sur-mer": "06", "gap": "05", "digne-les-bains": "04",
    "chambery": "73", "vienne": "38", "roanne": "42", "bourg-en-bresse": "01",
    "auxerre": "89", "nevers": "58", "macon": "71", "chalon-sur-saone": "71", "belfort": "90",
    "vesoul": "70", "lons-le-saunier": "39", "dole": "39", "epinal": "88", "thionville": "57",
    "bar-le-duc": "55", "verdun": "55", "charleville-mezieres": "08", "troyes": "10", "chalons-en-champagne": "51",
    "chaumont": "52", "beauvais": "60", "compiegne": "60", "creil": "60", "laon": "02", "saint-quentin": "02",
    "soissons": "02", "arras": "62", "boulogne-sur-mer": "62", "lens": "62", "douai": "59", "valenciennes": "59",
    "evreux": "27", "dieppe": "76", "cherbourg": "50", "saint-lo": "50", "alencon": "61",
    "chartres": "28", "dreux": "28", "blois": "41", "chateauroux": "36",
    "saint-brieuc": "22", "lorient": "56", "vannes": "56", "saint-malo": "35", "laval": "53",
    "cholet": "49", "la roche-sur-yon": "85", "niort": "79", "angouleme": "16", "saintes": "17",
    "chatellerault": "86", "gueret": "23", "tulle": "19", "brive-la-gaillarde": "19", "perigueux": "24",
    "bergerac": "24", "agen": "47", "villeneuve-sur-lot": "47", "mont-de-marsan": "40", "dax": "40", "auch": "32"
}

def extract_dept_code(dept_str):
    if not dept_str:
        return None
    s = str(dept_str).strip().upper()
    import re, unicodedata
    m = re.match(r'^(\d{2,3}|2A|2B)', s)
    if m and m.group(1) in FRENCH_DEPARTMENTS:
        return m.group(1)
    def clean(t):
        return ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if unicodedata.category(c) != 'Mn')
    c_s = clean(s)
    for code, name in FRENCH_DEPARTMENTS.items():
        if clean(name) == c_s or clean(f"{code} - {name}") == c_s or clean(f"{name} ({code})") == c_s:
            return code
    return None

def validate_france_dept_and_commune(dept_str, commune_str):
    """Vérifie la cohérence entre le département français et la commune renseignée."""
    if not dept_str or not str(dept_str).strip():
        return False, "Le département français est obligatoire lorsque le pays est France.", None
    
    code = extract_dept_code(dept_str)
    if not code or code not in FRENCH_DEPARTMENTS:
        return False, f"Le département '{dept_str}' n'est pas un département français reconnu (sélectionnez un département de 01 à 976).", None
    
    canonical_dept = f"{code} - {FRENCH_DEPARTMENTS[code]}"
    
    if not commune_str or not str(commune_str).strip():
        return True, "", canonical_dept
    
    import re, unicodedata
    def clean(t):
        return ''.join(c for c in unicodedata.normalize('NFD', t.lower()) if unicodedata.category(c) != 'Mn')
    
    c_clean = clean(str(commune_str).strip())
    
    # Vérification 1 : code postal dans la commune
    cp_match = re.search(r'\b(\d{5})\b', str(commune_str))
    if cp_match:
        cp = cp_match.group(1)
        cp_dept = cp[:3] if cp.startswith(('97', '98')) else cp[:2]
        if cp_dept.startswith('20'):
            if code not in ('2A', '2B'):
                return False, f"Incohérence détectée : le code postal {cp} correspond à la Corse (2A/2B), or vous avez sélectionné '{canonical_dept}'.", canonical_dept
        elif cp_dept != code:
            expected_name = FRENCH_DEPARTMENTS.get(cp_dept, cp_dept)
            return False, f"Incohérence détectée : le code postal {cp} correspond au département {cp_dept} ({expected_name}), or vous avez sélectionné '{canonical_dept}'.", canonical_dept

    # Vérification 2 : Ville répertoriée dans le référentiel des communes
    for city_key, city_dept in FRENCH_CITIES_DEPTS.items():
        if c_clean == city_key or c_clean.startswith(city_key + " ") or c_clean.endswith(" " + city_key):
            if city_dept != code:
                expected_dept_name = FRENCH_DEPARTMENTS.get(city_dept, city_dept)
                return False, f"Incohérence détectée : la commune '{commune_str.strip()}' est rattachée au département {city_dept} ({expected_dept_name}), or vous avez sélectionné '{canonical_dept}'.", canonical_dept
            break

    return True, "", canonical_dept

def is_valid_country(country_name):
    if not country_name or not str(country_name).strip():
        return True, ""
    c_clean = str(country_name).strip()
    import unicodedata
    def strip_accents(text):
        return ''.join(c for c in unicodedata.normalize('NFD', text) if unicodedata.category(c) != 'Mn')
    c_norm = strip_accents(c_clean.lower())
    for rc in ALLOWED_COUNTRIES:
        if strip_accents(rc.lower()) == c_norm:
            return True, rc
    return False, None

def validate_birth_date_and_age(birth_date_str):
    if not birth_date_str or not str(birth_date_str).strip():
        return None, None
    s = str(birth_date_str).strip()
    try:
        if "/" in s:
            p = s.split("/")
            d, m, y = int(p[0]), int(p[1]), int(p[2])
            bdate = datetime(y, m, d).date()
        else:
            bdate = datetime.strptime(s, "%Y-%m-%d").date()
    except Exception:
        return None, "Format de date de naissance invalide (attendu AAAA-MM-JJ ou JJ/MM/AAAA)."
    
    today = datetime.now().date()
    if bdate > today:
        return None, "La date de naissance ne peut pas être située dans le futur."
    
    age = today.year - bdate.year - ((today.month, today.day) < (bdate.month, bdate.day))
    if age < 18:
        return age, "Âge minimum requis : 18 ans pour accéder à la plateforme Affinity."
    if age > 120:
        return age, "Date de naissance incohérente (âge calculé supérieur à 120 ans)."
    
    return age, None

def hash_password(password: str, salt: str = None):
    if not salt:
        salt = secrets.token_hex(16)
    hashed = hashlib.sha256((salt + password).encode("utf-8")).hexdigest()
    return salt, hashed

def verify_password(password: str, salt: str, password_hash: str) -> bool:
    if not salt or not password_hash or not password:
        return False
    calc = hashlib.sha256((salt + password).encode("utf-8")).hexdigest()
    return secrets.compare_digest(calc, password_hash)

def mask_email(email: str) -> str:
    if not email or "@" not in email:
        return "adresse e-mail inconnue"
    parts = email.strip().split("@")
    user, domain = parts[0], parts[1]
    if len(user) <= 2:
        masked_user = user[0] + "*"
    else:
        masked_user = user[0] + "*" * min(len(user) - 2, 6) + user[-1]
    return f"{masked_user}@{domain}"

# === POLITIQUE DE SÉCURITÉ DES MOTS DE PASSE & ANTI BRUTE-FORCE ===
_FAILED_LOGINS = {}  # {(ip, login_norm): [timestamps_float]}
_LOGIN_MAX_ATTEMPTS = 5
_LOGIN_WINDOW_SEC = 15 * 60
_LOGIN_LOCKOUT_SEC = 5 * 60

def validate_password_policy(password: str, pseudo: str = None):
    """Vérifie les règles de complexité d'un mot de passe.
    Retourne (True, None) si valide, sinon (False, message_erreur_fr)."""
    pwd = (password or "")
    if len(pwd) < 8:
        return False, "Le mot de passe doit contenir au moins 8 caractères."
    if len(pwd) > 128:
        return False, "Le mot de passe ne doit pas dépasser 128 caractères."
    if not re.search(r"[A-Z]", pwd):
        return False, "Le mot de passe doit contenir au moins une lettre majuscule (A-Z)."
    if not re.search(r"[a-z]", pwd):
        return False, "Le mot de passe doit contenir au moins une lettre minuscule (a-z)."
    if not re.search(r"[0-9]", pwd):
        return False, "Le mot de passe doit contenir au moins un chiffre (0-9)."
    if not re.search(r"[^A-Za-z0-9\s]", pwd):
        return False, "Le mot de passe doit contenir au moins un caractère spécial (ex : ! @ # $ % ? * - _)."
    if pseudo and pwd.strip().lower() == str(pseudo).strip().lower():
        return False, "Le mot de passe ne peut pas être identique à votre pseudo."
    return True, None

def _check_login_rate_limit(key):
    """Retourne (is_blocked, retry_after_sec)."""
    now = time.time()
    attempts = [t for t in _FAILED_LOGINS.get(key, []) if now - t < _LOGIN_WINDOW_SEC]
    _FAILED_LOGINS[key] = attempts
    if len(attempts) >= _LOGIN_MAX_ATTEMPTS:
        remaining = int(_LOGIN_LOCKOUT_SEC - (now - attempts[-1]))
        if remaining > 0:
            return True, remaining
        _FAILED_LOGINS[key] = []
    return False, 0

def _record_failed_login(key):
    now = time.time()
    attempts = [t for t in _FAILED_LOGINS.get(key, []) if now - t < _LOGIN_WINDOW_SEC]
    attempts.append(now)
    _FAILED_LOGINS[key] = attempts

def _clear_failed_logins(key):
    _FAILED_LOGINS.pop(key, None)

DEFAULT_INACTIVITY_TIMEOUT_MINUTES = 10

def _parse_iso_utc(ts_str: str):
    if not ts_str:
        return None
    s = str(ts_str).strip()
    if s.endswith("Z"):
        s = s[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(timezone.utc)
    except Exception:
        try:
            dt = datetime.strptime(s[:19], "%Y-%m-%d %H:%M:%S")
            return dt.replace(tzinfo=timezone.utc)
        except Exception:
            return None

def get_inactivity_timeout_minutes(conn=None) -> int:
    """Lit le délai de déconnexion automatique (en minutes) depuis app_settings.
    Défaut : 10 minutes. 0 = désactivé."""
    close_after = False
    try:
        if conn is None:
            conn = get_db()
            close_after = True
        row = conn.execute(
            "SELECT value FROM app_settings WHERE key = 'inactivity_timeout_minutes'"
        ).fetchone()
        if not row or row[0] is None or str(row[0]).strip() == "":
            return DEFAULT_INACTIVITY_TIMEOUT_MINUTES
        val = int(str(row[0]).strip())
        return max(0, min(1440, val))
    except Exception:
        return DEFAULT_INACTIVITY_TIMEOUT_MINUTES
    finally:
        if close_after and conn is not None:
            conn.close()

def create_session(profile_id: int) -> str:
    token = secrets.token_hex(32)
    now_iso = datetime.now(timezone.utc).isoformat()
    expires = datetime.now(timezone.utc) + timedelta(days=30)
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO sessions (token, profile_id, expires_at, last_activity_at) VALUES (?, ?, ?, ?)",
        (token, profile_id, expires.isoformat(), now_iso),
    )
    conn.commit()
    try:
        c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_pseudo_unique_nocase ON profiles(LOWER(TRIM(pseudo)))")
        conn.commit()
    except sqlite3.IntegrityError:
        pass
    conn.close()
    return token

def record_user_login(profile_id: int, method: str = "password", handler=None):
    """Met à jour last_login_at sur le profil et enregistre l'événement dans connection_history + user_actions_history."""
    try:
        now_utc_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        conn = get_db()
        c = conn.cursor()
        c.execute("SELECT pseudo, role FROM profiles WHERE id = ?", (profile_id,))
        row = c.fetchone()
        if not row:
            conn.close()
            return None
        pseudo = row["pseudo"] or f"Profil #{profile_id}"
        role = row["role"] or "guest"

        ip_addr = None
        user_agent = None
        if handler is not None:
            try:
                xff = handler.headers.get("X-Forwarded-For")
                ip_addr = xff.split(",")[0].strip() if xff else (handler.client_address[0] if handler.client_address else None)
                user_agent = (handler.headers.get("User-Agent") or "")[:240] or None
            except Exception:
                pass

        c.execute("UPDATE profiles SET last_login_at = ? WHERE id = ?", (now_utc_iso, profile_id))
        c.execute("""
            INSERT INTO connection_history (profile_id, pseudo, role, login_method, ip_address, user_agent, connected_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (profile_id, pseudo, role, method, ip_addr, user_agent, now_utc_iso))

        method_lbl = {
            "password": "Identifiant & mot de passe",
            "register": "Inscription initiale",
            "session": "Session active",
        }.get(method, method)
        log_user_action(
            c,
            profile_id=profile_id,
            pseudo=pseudo,
            action_category="connexion",
            action_type="USER_LOGIN",
            nature="Connexion",
            target_id=profile_id,
            target_label=f"Connexion • {pseudo}",
            summary=f"Connexion au compte ({method_lbl})",
            details={"method": method, "ip": ip_addr, "connected_at": now_utc_iso},
            created_at=now_utc_iso
        )
        conn.commit()
        conn.close()
        return now_utc_iso
    except Exception as ex:
        print(f"[LOGIN TRACKING WARNING] {ex}")
        return None

def parse_access_list(raw_val):
    """Normalise allowed_packs / allowed_classes en 'ALL' ou liste d'entiers."""
    if raw_val is None or raw_val == "" or raw_val == "ALL":
        return "ALL"
    try:
        parsed = json.loads(raw_val) if isinstance(raw_val, str) else raw_val
    except Exception:
        return "ALL"
    if parsed == "ALL":
        return "ALL"
    if isinstance(parsed, list):
        res = []
        for x in parsed:
            try:
                res.append(int(x))
            except Exception:
                pass
        return res
    return "ALL"

def parse_types_list(raw_val):
    """Normalise allowed_types en 'ALL' ou liste de chaînes normalisées."""
    if raw_val is None or raw_val == "" or raw_val == "ALL":
        return "ALL"
    try:
        parsed = json.loads(raw_val) if isinstance(raw_val, str) else raw_val
    except Exception:
        return "ALL"
    if parsed == "ALL":
        return "ALL"
    if isinstance(parsed, list):
        return [str(x).strip().upper() for x in parsed if str(x).strip()]
    return "ALL"

def apply_approved_access_request(c, req):
    """Applique dans profile_question_access une demande approuvée (classe, pack ou thématique/sujet)."""
    import re
    pid = req["profile_id"]
    target_type = str(req["target_type"] or "").lower()
    target_value = req["target_value"]
    action_type = req["action_type"] if "action_type" in req.keys() and req["action_type"] else "grant"

    c.execute("SELECT allowed_packs, allowed_classes FROM profile_question_access WHERE profile_id = ?", (pid,))
    pqa = c.fetchone()
    raw_cls = parse_access_list(pqa["allowed_classes"] if pqa else "ALL")
    raw_pks = parse_access_list(pqa["allowed_packs"] if pqa else "ALL")

    if target_type == "classe":
        m = re.search(r'\d+', str(target_value))
        if m:
            cl_num = int(m.group(0))
            c.execute("SELECT DISTINCT classe FROM questions WHERE classe != 8")
            all_classes_db = [int(r["classe"]) for r in c.fetchall()]
            curr_set = set(all_classes_db) if raw_cls == "ALL" else set(raw_cls)
            if action_type == "revoke":
                if cl_num in curr_set and cl_num != 1:
                    curr_set.remove(cl_num)
            else:
                curr_set.add(cl_num)
            curr_set.add(1)
            final_list = sorted(curr_set)
            c.execute("""
                INSERT INTO profile_question_access (profile_id, allowed_classes, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(profile_id) DO UPDATE SET allowed_classes = excluded.allowed_classes, updated_at = CURRENT_TIMESTAMP
            """, (pid, json.dumps(final_list)))

    elif target_type == "pack":
        try:
            m = re.search(r'\d+', str(target_value))
            pk_id = int(m.group(0)) if m else int(target_value)
            c.execute("SELECT id FROM question_packs")
            all_packs_db = [int(r["id"]) for r in c.fetchall()]
            curr_set = set(all_packs_db) if raw_pks == "ALL" else set(raw_pks)
            if action_type == "revoke":
                curr_set.discard(pk_id)
            else:
                curr_set.add(pk_id)
            final_list = sorted(curr_set)
            c.execute("""
                INSERT INTO profile_question_access (profile_id, allowed_packs, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(profile_id) DO UPDATE SET allowed_packs = excluded.allowed_packs, updated_at = CURRENT_TIMESTAMP
            """, (pid, json.dumps(final_list)))
        except Exception:
            pass

    elif target_type == "thematique" and action_type != "revoke":
        raw_target = str(target_value or "").strip()
        if " - " in raw_target:
            th_part, sj_part = [part.strip() for part in raw_target.split(" - ", 1)]
            th_variants = ("Gouts", "Goûts") if th_part in ("Gouts", "Goûts") else (th_part,)
            placeholders = ",".join("?" for _ in th_variants)
            c.execute(
                f"SELECT DISTINCT classe, pack_id FROM questions WHERE classe != 8 AND status = 'validated' AND thematique IN ({placeholders}) AND sujet = ?",
                (*th_variants, sj_part)
            )
        else:
            th_variants = ("Gouts", "Goûts") if raw_target in ("Gouts", "Goûts") else (raw_target,)
            placeholders = ",".join("?" for _ in th_variants)
            c.execute(
                f"SELECT DISTINCT classe, pack_id FROM questions WHERE classe != 8 AND status = 'validated' AND thematique IN ({placeholders})",
                th_variants
            )
        rows = c.fetchall()
        if rows:
            req_classes = set(int(r["classe"]) for r in rows)
            req_packs = set(int(r["pack_id"]) for r in rows)
            if raw_cls != "ALL":
                next_cls = sorted(set(raw_cls) | req_classes | {1})
                c.execute("""
                    INSERT INTO profile_question_access (profile_id, allowed_classes, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                    ON CONFLICT(profile_id) DO UPDATE SET allowed_classes = excluded.allowed_classes, updated_at = CURRENT_TIMESTAMP
                """, (pid, json.dumps(next_cls)))
            if raw_pks != "ALL":
                next_pks = sorted(set(raw_pks) | req_packs)
                c.execute("""
                    INSERT INTO profile_question_access (profile_id, allowed_packs, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                    ON CONFLICT(profile_id) DO UPDATE SET allowed_packs = excluded.allowed_packs, updated_at = CURRENT_TIMESTAMP
                """, (pid, json.dumps(next_pks)))

def get_full_profile_data(c, profile_id):
    c.execute("""
        SELECT p.id, p.pseudo, p.code_profil, p.avatar, p.role, p.email, p.created_at, p.last_login_at,
               COALESCE(p.is_ai, 0) as is_ai,
               (SELECT COUNT(*) FROM connection_history WHERE profile_id = p.id) as login_count,
               i.prenom, i.nom, i.sexe, i.date_naissance, i.ville, i.statut, i.bio,
               i.situation_famille, i.recherche_de, i.orientation_sexuelle,
               i.pays_naissance, i.habite_pays, i.habite_region_dept, i.habite_commune,
               i.travail_pays, i.travail_region_dept, i.travail_commune,
               i.taille, i.poids, i.pointure, i.tour_poitrine, i.tour_taille, i.tour_hanches, i.mensurations,
               i.origines, i.couleur_cheveux, i.style, i.aime_chez_moi, i.aime_pas_chez_moi,
               (CASE WHEN i.sexe IN (1, 2) AND i.date_naissance IS NOT NULL AND (i.habite_commune IS NOT NULL OR i.ville IS NOT NULL) AND i.bio IS NOT NULL AND TRIM(i.bio) != '' THEN 1 ELSE 0 END) as has_identity,
               (SELECT COUNT(DISTINCT question_id) FROM answers WHERE profile_id = p.id) as answers_count,
               (SELECT COUNT(DISTINCT a.question_id) FROM answers a JOIN questions q ON a.question_id = q.id WHERE a.profile_id = p.id AND q.classe = 8) as identity_answers_count,
               (SELECT COUNT(DISTINCT question_id) FROM identity_answers_self WHERE profile_id = p.id AND (valeur_num IS NOT NULL OR (valeur_text IS NOT NULL AND TRIM(valeur_text) != ''))) as identity_self_count,
               (SELECT COUNT(DISTINCT question_id) FROM identity_answers_partner WHERE profile_id = p.id AND (indifferent = 1 OR (min_val IS NOT NULL AND max_val IS NOT NULL) OR (options_json IS NOT NULL AND options_json != '[]' AND options_json != ''))) as identity_partner_count,
               (SELECT COUNT(*) FROM questions WHERE classe = 8) as identity_questions_total,
               pqa.allowed_packs, pqa.allowed_classes, pqa.allowed_types
        FROM profiles p
        LEFT JOIN identity_cards i ON p.id = i.profile_id
        LEFT JOIN profile_question_access pqa ON p.id = pqa.profile_id
        WHERE p.id = ?
    """, (profile_id,))
    row = c.fetchone()
    if not row:
        return None
    p = dict(row)
    p["is_ai"] = bool(p.get("is_ai") or str(p.get("code_profil") or "").startswith("AFF-IA-") or p.get("avatar") == "IA")
    p["question_access"] = {
        "allowed_packs": parse_access_list(p.get("allowed_packs")),
        "allowed_classes": parse_access_list(p.get("allowed_classes")),
        "allowed_types": parse_types_list(p.get("allowed_types"))
    }
    if p.get("date_naissance"):
        p_age, _ = validate_birth_date_and_age(p["date_naissance"])
        p["age"] = p_age
    else:
        p["age"] = None
    p["identity_self_answers_count"] = max(p.get("identity_answers_count", 0), p.get("identity_self_count", 0))
    p["identity_partner_answers_count"] = p.get("identity_partner_count", 0)

    p_sexe = p.get("sexe") or 0
    tot_p = 12 if p_sexe == 1 else (13 if p_sexe == 2 else 14)
    tot_t = 13 if p_sexe == 1 else (12 if p_sexe == 2 else 14)
    has_card = bool(p_sexe in (1, 2) and p.get("date_naissance") and (p.get("habite_commune") or p.get("ville")) and p.get("bio"))
    self_cnt = p["identity_self_answers_count"]
    partner_cnt = p["identity_partner_answers_count"]
    p_self_pct = round((self_cnt / tot_p) * 100) if tot_p > 0 else 0
    p_partner_pct = round((partner_cnt / tot_t) * 100) if tot_t > 0 else 0
    p["has_identity"] = has_card
    p["self_completion_pct"] = min(100, p_self_pct)
    p["partner_completion_pct"] = min(100, p_partner_pct)
    p["is_completed"] = True if p.get("role") == "admin" else bool(has_card and p_self_pct >= 95 and p_partner_pct >= 95)
    return p

def get_session_profile_with_reason(token: str, is_production: bool = False):
    """Retourne (prof_data, reason, timeout_minutes).
    Si is_production=True et inactivity_timeout_minutes > 0, expire la session après inactivité."""
    if not token:
        return None, "missing_token", DEFAULT_INACTIVITY_TIMEOUT_MINUTES
    conn = get_db()
    c = conn.cursor()
    timeout_min = get_inactivity_timeout_minutes(conn)
    now_dt = datetime.now(timezone.utc)
    now_str = now_dt.isoformat()
    row = c.execute("""
        SELECT profile_id, created_at, last_activity_at
        FROM sessions
        WHERE token = ? AND expires_at > ?
    """, (token, now_str)).fetchone()
    if not row:
        conn.close()
        return None, "invalid_session", timeout_min

    # Vérification du délai d'inactivité en production uniquement
    last_dt = _parse_iso_utc(row["last_activity_at"]) or _parse_iso_utc(row["created_at"])
    if is_production and timeout_min > 0 and last_dt is not None:
        elapsed_sec = (now_dt - last_dt).total_seconds()
        if elapsed_sec >= timeout_min * 60:
            c.execute("DELETE FROM sessions WHERE token = ?", (token,))
            conn.commit()
            conn.close()
            return None, "inactivity_timeout", timeout_min

    # Mise à jour throttlé de last_activity_at (au plus une écriture toutes les 30 secondes)
    if last_dt is None or (now_dt - last_dt).total_seconds() >= 30:
        c.execute("UPDATE sessions SET last_activity_at = ? WHERE token = ?", (now_str, token))
        conn.commit()

    prof_data = get_full_profile_data(c, row["profile_id"])
    conn.close()
    if prof_data and not prof_data.get("last_login_at"):
        recorded_ts = record_user_login(row["profile_id"], method="session")
        if recorded_ts:
            prof_data["last_login_at"] = recorded_ts
            prof_data["login_count"] = max(1, prof_data.get("login_count") or 0)
    return prof_data, None, timeout_min

def get_session_profile(token: str, is_production: bool = False):
    prof_data, _, _ = get_session_profile_with_reason(token, is_production=is_production)
    return prof_data

def delete_session(token: str):
    if not token:
        return
    conn = get_db()
    c = conn.cursor()
    c.execute("DELETE FROM sessions WHERE token = ?", (token,))
    conn.commit()
    try:
        c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_pseudo_unique_nocase ON profiles(LOWER(TRIM(pseudo)))")
        conn.commit()
    except sqlite3.IntegrityError:
        pass
    conn.close()

def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=30.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 30000")
    return conn

def init_db():
    conn = get_db()
    conn.execute("PRAGMA journal_mode = WAL")
    c = conn.cursor()
    
    # Table des profils (Pseudo)
    c.execute('''
        CREATE TABLE IF NOT EXISTS profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pseudo TEXT NOT NULL UNIQUE,
            code_profil TEXT UNIQUE,
            avatar TEXT DEFAULT 'user',
            role TEXT DEFAULT 'guest', -- 'admin', 'subscriber', 'guest'
            password_hash TEXT,
            salt TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # Table des sessions actives
    c.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            profile_id INTEGER NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            expires_at TIMESTAMP NOT NULL,
            last_activity_at TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id)
        )
    ''')
    conn.commit()
    # Migration automatique de la colonne last_activity_at si absente
    c.execute("PRAGMA table_info(sessions)")
    _session_cols = [col["name"] for col in c.fetchall()]
    if "last_activity_at" not in _session_cols:
        c.execute("ALTER TABLE sessions ADD COLUMN last_activity_at TIMESTAMP")
        c.execute("UPDATE sessions SET last_activity_at = created_at WHERE last_activity_at IS NULL")
        conn.commit()
    
    # Migration automatique pour ajouter les colonnes role, code_profil, password_hash, salt, email si elles n'existent pas
    c.execute("PRAGMA table_info(profiles)")
    existing_cols = [col["name"] for col in c.fetchall()]
    if "role" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN role TEXT DEFAULT 'guest'")
        conn.commit()
    if "code_profil" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN code_profil TEXT")
        c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_code_profil ON profiles(code_profil)")
        conn.commit()
    if "consent_accepted_at" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN consent_accepted_at TEXT")
        conn.commit()
    if "consent_version" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN consent_version TEXT")
        conn.commit()
    if "password_hash" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN password_hash TEXT")
        conn.commit()
    if "salt" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN salt TEXT")
        conn.commit()
    if "email" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN email TEXT")
        conn.commit()
    if "is_ai" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN is_ai INTEGER DEFAULT 0")
        conn.commit()
    if "last_login_at" not in existing_cols:
        c.execute("ALTER TABLE profiles ADD COLUMN last_login_at TEXT")
        conn.commit()

    # Table d'historique détaillé des connexions
    c.execute('''
        CREATE TABLE IF NOT EXISTS connection_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_id INTEGER NOT NULL,
            pseudo TEXT,
            role TEXT,
            login_method TEXT DEFAULT 'password',
            ip_address TEXT,
            user_agent TEXT,
            connected_at TEXT NOT NULL,
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    c.execute("CREATE INDEX IF NOT EXISTS idx_ch_profile_id ON connection_history(profile_id)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_ch_connected_at ON connection_history(connected_at)")
    conn.commit()

    # Marquer automatiquement les profils IA et retirer l'ancien suffixe texte redondant [IA]
    c.execute("""
        UPDATE profiles
        SET is_ai = 1
        WHERE COALESCE(is_ai, 0) = 0
          AND (code_profil LIKE 'AFF-IA-%' OR avatar = 'IA' OR pseudo LIKE '%[IA]%')
    """)
    c.execute("""
        UPDATE profiles
        SET pseudo = TRIM(REPLACE(pseudo, ' [IA]', ''))
        WHERE is_ai = 1 AND pseudo LIKE '%[IA]%'
    """)
    conn.commit()

    # Table des demandes de réinitialisation de mot de passe oublié
    c.execute('''
        CREATE TABLE IF NOT EXISTS password_resets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_id INTEGER NOT NULL,
            reset_code TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            expires_at TIMESTAMP NOT NULL,
            used INTEGER DEFAULT 0,
            FOREIGN KEY (profile_id) REFERENCES profiles(id)
        )
    ''')
    conn.commit()

    # Initialisation de l'administrateur unique par défaut (pseudo ar30960, code_profil ADM-1)
    c.execute("SELECT id, password_hash, salt FROM profiles WHERE id = 1")
    admin_row = c.fetchone()
    if not admin_row:
        s, h = hash_password("Admin2026!")
        c.execute("INSERT INTO profiles (id, pseudo, avatar, role, code_profil, password_hash, salt) VALUES (1, 'ar30960', 'user', 'admin', 'ADM-1', ?, ?)", (h, s))
        conn.commit()
    else:
        c.execute("UPDATE profiles SET pseudo = 'ar30960', role = 'admin', code_profil = 'ADM-1' WHERE id = 1")
        conn.commit()
    
    # Mot de passe par défaut pour l'administrateur ar30960 (Admin2026!)
    c.execute("SELECT id, password_hash, salt FROM profiles WHERE id = 1")
    admin_row = c.fetchone()
    if admin_row and not admin_row["password_hash"]:
        s, h = hash_password("Admin2026!")
        c.execute("UPDATE profiles SET salt = ?, password_hash = ? WHERE id = 1", (s, h))
        conn.commit()

    # Mots de passe initiaux pour les autres profils existants (Affinity2026!)
    c.execute("SELECT id, password_hash FROM profiles WHERE id > 1 AND (password_hash IS NULL OR password_hash = '')")
    for row in c.fetchall():
        s, h = hash_password("Affinity2026!")
        c.execute("UPDATE profiles SET salt = ?, password_hash = ? WHERE id = ?", (s, h, row["id"]))
    conn.commit()
    
    # Génération des codes profils manquants (ADM-x pour admin, AFF-x pour les autres)
    c.execute("SELECT id, role, code_profil FROM profiles")
    all_profs = c.fetchall()
    for prof in all_profs:
        if not prof["code_profil"]:
            prefix = "ADM" if prof["role"] == "admin" else "AFF"
            c.execute("UPDATE profiles SET code_profil = ? WHERE id = ?", (f"{prefix}-{prof['id']}", prof["id"]))
    conn.commit()
    
    # Migration du type de question 'MULTI' vers 'M'
    c.execute("UPDATE questions SET type = 'M' WHERE type = 'MULTI'")
    conn.commit()
    
    # Table des fiches d'identité détaillées (Facultative à la saisie, mais obligatoire pour le calcul d'affinité)
    c.execute('''
        CREATE TABLE IF NOT EXISTS identity_cards (
            profile_id INTEGER PRIMARY KEY,
            nom TEXT,
            prenom TEXT,
            date_naissance TEXT,
            sexe INTEGER DEFAULT 0, -- 0: Tous / Non spécifié, 1: Homme, 2: Femme
            ville TEXT,
            statut TEXT,
            bio TEXT,
            taille INTEGER, -- en cm
            poids INTEGER, -- en kg
            pointure REAL,
            mensurations TEXT,
            origines TEXT,
            couleur_cheveux TEXT,
            style TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    # Normaliser les anciennes listes de chaînes (ex: '["1"]') en entiers ('[1]')
    c.execute("SELECT profile_id, allowed_packs, allowed_classes FROM profile_question_access")
    for pqa_row in c.fetchall():
        norm_pks = parse_access_list(pqa_row["allowed_packs"])
        norm_cls = parse_access_list(pqa_row["allowed_classes"])
        new_ap_str = "ALL" if norm_pks == "ALL" else json.dumps(norm_pks)
        new_ac_str = "ALL" if norm_cls == "ALL" else json.dumps(norm_cls)
        if new_ap_str != (pqa_row["allowed_packs"] or "ALL") or new_ac_str != (pqa_row["allowed_classes"] or "ALL"):
            c.execute(
                "UPDATE profile_question_access SET allowed_packs = ?, allowed_classes = ? WHERE profile_id = ?",
                (new_ap_str, new_ac_str, pqa_row["profile_id"])
            )
    conn.commit()
    
    # Migration automatique des colonnes morphologiques, d'adresse et de style pour identity_cards
    c.execute("PRAGMA table_info(identity_cards)")
    id_cols = [col["name"] for col in c.fetchall()]
    for col_name, col_type in [
        ("taille", "INTEGER"),
        ("poids", "INTEGER"),
        ("pointure", "REAL"),
        ("mensurations", "TEXT"),
        ("tour_poitrine", "REAL"),
        ("tour_taille", "REAL"),
        ("tour_hanches", "REAL"),
        ("origines", "TEXT"),
        ("couleur_cheveux", "TEXT"),
        ("style", "TEXT"),
        ("aime_chez_moi", "TEXT"),
        ("aime_pas_chez_moi", "TEXT"),
        ("pays_naissance", "TEXT"),
        ("habite_pays", "TEXT"),
        ("habite_region_dept", "TEXT"),
        ("habite_commune", "TEXT"),
        ("travail_pays", "TEXT"),
        ("travail_region_dept", "TEXT"),
        ("travail_commune", "TEXT"),
        ("situation_famille", "TEXT"),
        ("recherche_de", "TEXT"),
        ("orientation_sexuelle", "TEXT")
    ]:
        if col_name not in id_cols:
            c.execute(f"ALTER TABLE identity_cards ADD COLUMN {col_name} {col_type}")
            conn.commit()

    # Migration automatique des données existantes : ville vers habite_commune
    c.execute("UPDATE identity_cards SET habite_commune = ville WHERE (habite_commune IS NULL OR habite_commune = '') AND (ville IS NOT NULL AND ville != '')")
    c.execute("UPDATE identity_cards SET habite_pays = 'France' WHERE habite_commune IS NOT NULL AND habite_commune != '' AND (habite_pays IS NULL OR habite_pays = '')")
    conn.commit()

    # Vérifier l'existence de config_reponses et n_quest_lie dans la table questions
    c.execute("PRAGMA table_info(questions)")
    q_cols = [col["name"] for col in c.fetchall()]
    if "config_reponses" not in q_cols:
        c.execute("ALTER TABLE questions ADD COLUMN config_reponses TEXT")
        conn.commit()
    if "n_quest_lie" not in q_cols:
        c.execute("ALTER TABLE questions ADD COLUMN n_quest_lie INTEGER DEFAULT 0")
        conn.commit()

    # Cohérence hiérarchique : basculer les questions attachées dans le Jeu 2 (pack_id = 2)
    c.execute("""
        UPDATE questions
        SET pack_id = 2
        WHERE n_quest_lie > 0
          AND n_quest_lie != id
          AND classe != 8
          AND pack_id != 2
    """)
    conn.commit()

    # Amorçage des questions de classe 8 (Identité) sans sujets fictifs (Thematique=Identite, Sujet=Identite)
    c.execute("SELECT count(*) as nb FROM questions WHERE classe = 8")
    if c.fetchone()["nb"] == 0:
        from migrate_classe8_config_reponses import QUESTIONS_CONFIG
        for item in QUESTIONS_CONFIG:
            cfg_json = json.dumps(item["config"], ensure_ascii=False)
            c.execute("""
                INSERT INTO questions (id, pack_id, cible, classe, thematique, sujet, type, texte, n_thema, n_sujet, config_reponses)
                VALUES (?, 1, ?, 8, 'Identité', 'Identité', 'P', ?, 8, 8, ?)
            """, (item["id_p"], item["cible"], item["texte_p"], cfg_json))
            c.execute("""
                INSERT INTO questions (id, pack_id, cible, classe, thematique, sujet, type, texte, n_thema, n_sujet, config_reponses)
                VALUES (?, 1, ?, 8, 'Identité', 'Identité', 'T', ?, 8, 8, ?)
            """, (item["id_t"], item["cible"], item["texte_t"], cfg_json))
        conn.commit()

    # Tables dédiées aux réponses d'identité : "+ sur vous" (soi) et "+ sur l'autre" (critères & tolérances)
    c.execute('''
        CREATE TABLE IF NOT EXISTS identity_answers_self (
            profile_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            valeur_num REAL,
            valeur_text TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (profile_id, question_id),
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
            FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        )
    ''')

    c.execute('''
        CREATE TABLE IF NOT EXISTS identity_answers_partner (
            profile_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            min_val REAL,
            max_val REAL,
            options_json TEXT, -- Liste JSON des options tolérées
            indifferent INTEGER DEFAULT 0, -- 1 si l'utilisateur coche "Indifférent"
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (profile_id, question_id),
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
            FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        )
    ''')
    conn.commit()

    # Synchronisation initiale douce : migrer les valeurs physiques existantes de identity_cards vers identity_answers_self si non renseignées
    c.execute("SELECT id, sujet FROM questions WHERE classe = 0")
    q_dict = {row["sujet"]: row["id"] for row in c.fetchall()}
    c.execute("SELECT profile_id, taille, poids, pointure, tour_poitrine, tour_taille, tour_hanches, couleur_cheveux, origines, style FROM identity_cards")
    for card_row in c.fetchall():
        pid = card_row["profile_id"]
        field_mappings = [
            ("Stature & Taille (cm)", card_row["taille"], None),
            ("Corpulence & Poids de forme", card_row["poids"], None),
            ("Pointure de chaussures", card_row["pointure"], None),
            ("Tour de poitrine", card_row["tour_poitrine"], None),
            ("Tour de taille", card_row["tour_taille"], None),
            ("Tour de hanches", card_row["tour_hanches"], None),
            ("Couleur & Nature des cheveux", None, card_row["couleur_cheveux"]),
            ("Origines culturelles", None, card_row["origines"]),
            ("Style vestimentaire & Allure", None, card_row["style"])
        ]
        for subj, v_num, v_txt in field_mappings:
            if subj in q_dict and (v_num is not None or (v_txt and v_txt.strip())):
                qid = q_dict[subj]
                c.execute("""
                    INSERT OR IGNORE INTO identity_answers_self (profile_id, question_id, valeur_num, valeur_text)
                    VALUES (?, ?, ?, ?)
                """, (pid, qid, float(v_num) if v_num is not None else None, str(v_txt).strip() if v_txt else None))
    conn.commit()

    # Table des notifications de suppression admin (visibles par les profils concernés dans le tableau de bord)
    c.execute('''
        CREATE TABLE IF NOT EXISTS admin_deletion_notices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_id INTEGER NOT NULL,
            item_type TEXT NOT NULL,
            title TEXT NOT NULL,
            summary TEXT,
            reason TEXT,
            deleted_by_pseudo TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            dismissed_at TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    conn.commit()

    # Table des demandes d'accès aux questions/classes/thématiques adressées à l'administrateur
    c.execute('''
        CREATE TABLE IF NOT EXISTS admin_access_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_id INTEGER NOT NULL,
            target_type TEXT NOT NULL, -- 'classe', 'thematique', 'pack'
            target_value TEXT NOT NULL,
            action_type TEXT DEFAULT 'grant', -- 'grant' (demande d'accès) ou 'revoke' (demande de suppression)
            status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            responded_at TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    # Normaliser les anciennes listes de chaînes (ex: '["1"]') en entiers ('[1]')
    c.execute("SELECT profile_id, allowed_packs, allowed_classes FROM profile_question_access")
    for pqa_row in c.fetchall():
        norm_pks = parse_access_list(pqa_row["allowed_packs"])
        norm_cls = parse_access_list(pqa_row["allowed_classes"])
        new_ap_str = "ALL" if norm_pks == "ALL" else json.dumps(norm_pks)
        new_ac_str = "ALL" if norm_cls == "ALL" else json.dumps(norm_cls)
        if new_ap_str != (pqa_row["allowed_packs"] or "ALL") or new_ac_str != (pqa_row["allowed_classes"] or "ALL"):
            c.execute(
                "UPDATE profile_question_access SET allowed_packs = ?, allowed_classes = ? WHERE profile_id = ?",
                (new_ap_str, new_ac_str, pqa_row["profile_id"])
            )
    conn.commit()
    c.execute("PRAGMA table_info(admin_access_requests)")
    aar_cols = [col["name"] for col in c.fetchall()]
    if "action_type" not in aar_cols:
        c.execute("ALTER TABLE admin_access_requests ADD COLUMN action_type TEXT DEFAULT 'grant'")
        conn.commit()
    
    # Table des autorisations de questionnaires par profil (Jeux/Packs, Classes, Types)
    c.execute('''
        CREATE TABLE IF NOT EXISTS profile_question_access (
            profile_id INTEGER PRIMARY KEY,
            allowed_packs TEXT DEFAULT 'ALL',   -- JSON list ou 'ALL'
            allowed_classes TEXT DEFAULT 'ALL', -- JSON list ou 'ALL'
            allowed_types TEXT DEFAULT 'ALL',   -- JSON list ou 'ALL'
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    # Normaliser les anciennes listes de chaînes (ex: '["1"]') en entiers ('[1]')
    c.execute("SELECT profile_id, allowed_packs, allowed_classes FROM profile_question_access")
    for pqa_row in c.fetchall():
        norm_pks = parse_access_list(pqa_row["allowed_packs"])
        norm_cls = parse_access_list(pqa_row["allowed_classes"])
        new_ap_str = "ALL" if norm_pks == "ALL" else json.dumps(norm_pks)
        new_ac_str = "ALL" if norm_cls == "ALL" else json.dumps(norm_cls)
        if new_ap_str != (pqa_row["allowed_packs"] or "ALL") or new_ac_str != (pqa_row["allowed_classes"] or "ALL"):
            c.execute(
                "UPDATE profile_question_access SET allowed_packs = ?, allowed_classes = ? WHERE profile_id = ?",
                (new_ap_str, new_ac_str, pqa_row["profile_id"])
            )
    conn.commit()
    
    # Table des demandes de match bilatérales entre abonnés
    c.execute('''
        CREATE TABLE IF NOT EXISTS match_requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sender_id INTEGER NOT NULL,
            receiver_id INTEGER NOT NULL,
            status TEXT DEFAULT 'pending', -- 'pending', 'accepted', 'declined'
            proposed_classes TEXT DEFAULT 'ALL',
            validated_classes TEXT DEFAULT 'ALL',
            proposed_restitution TEXT DEFAULT 'percentage', -- 'percentage' ou 'detail'
            validated_restitution TEXT DEFAULT 'percentage', -- 'percentage' ou 'detail'
            result_json TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            responded_at TIMESTAMP,
            FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE,
            FOREIGN KEY (receiver_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    c.execute("PRAGMA table_info(match_requests)")
    mr_cols = [col["name"] for col in c.fetchall()]
    if "proposed_restitution" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN proposed_restitution TEXT DEFAULT 'percentage'")
        conn.commit()
    if "validated_restitution" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN validated_restitution TEXT DEFAULT 'percentage'")
        conn.commit()
    if "result_json" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN result_json TEXT")
        conn.commit()
    if "is_admin_discreet" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN is_admin_discreet INTEGER DEFAULT 0")
        conn.commit()
    if "sender_allow_ai" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN sender_allow_ai INTEGER DEFAULT 1")
        conn.commit()
    if "receiver_allow_ai" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN receiver_allow_ai INTEGER DEFAULT 1")
        conn.commit()
    if "proposed_ai_classes" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN proposed_ai_classes TEXT DEFAULT '{}'")
        conn.commit()
    if "validated_ai_classes" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN validated_ai_classes TEXT DEFAULT '{}'")
        conn.commit()
    if "proposed_private_classes" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN proposed_private_classes TEXT DEFAULT '{}'")
        conn.commit()
    if "validated_private_classes" not in mr_cols:
        c.execute("ALTER TABLE match_requests ADD COLUMN validated_private_classes TEXT DEFAULT '{}'")
        conn.commit()


    # Table d'historique des calculs d'affinités de l'administrateur
    c.execute('''
        CREATE TABLE IF NOT EXISTS admin_match_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            requester_id INTEGER,
            profile1_id INTEGER NOT NULL,
            profile2_id INTEGER NOT NULL,
            p1_pseudo TEXT,
            p2_pseudo TEXT,
            score_global INTEGER DEFAULT 0,
            total_questions_communes INTEGER DEFAULT 0,
            identity_compat_level TEXT,
            identity_compat_score INTEGER DEFAULT 0,
            distance_km REAL,
            result_json TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (profile1_id) REFERENCES profiles(id) ON DELETE CASCADE,
            FOREIGN KEY (profile2_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')

    # Table d'historique horodaté des échanges de questions IA entre membres (et simulations admin)
    c.execute('''
        CREATE TABLE IF NOT EXISTS affinity_ai_exchanges (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            asker_id INTEGER NOT NULL,
            target_id INTEGER NOT NULL,
            match_id INTEGER,
            is_admin_sim INTEGER DEFAULT 0,
            admin_id INTEGER,
            question TEXT NOT NULL,
            answer TEXT NOT NULL,
            engine TEXT DEFAULT 'affinity-local',
            detail_json TEXT,
            scope_json TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (asker_id) REFERENCES profiles(id) ON DELETE CASCADE,
            FOREIGN KEY (target_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    
    # Table des jeux de questions (Packs / Domaines d'application)
    c.execute('''
        CREATE TABLE IF NOT EXISTS question_packs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT UNIQUE NOT NULL,
            nom TEXT NOT NULL,
            description TEXT
        )
    ''')
    
    # Table des questions
    # cible : 0-Tous, 1-Homme, 2-Femme
    # classe : 0-Non définies, 1-Au quotidien, 2-Personnelles, 3-Intimes, 4-Privées, 5-A caractère sexuel, 8-Identité, 9-Interdits/Fantasmes
    # type : 'G' (Goûts unique) ou 'MULTI' (V, A, D, P)
    c.execute('''
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            pack_id INTEGER NOT NULL,
            cible INTEGER DEFAULT 0,
            classe INTEGER DEFAULT 1,
            thematique TEXT NOT NULL,
            sujet TEXT NOT NULL,
            type TEXT NOT NULL, -- 'G' ou 'MULTI'
            texte TEXT NOT NULL,
            status TEXT DEFAULT 'validated',
            n_quest_lie INTEGER DEFAULT 0,
            FOREIGN KEY (pack_id) REFERENCES question_packs(id)
        )
    ''')
    
    # S'assurer que le Pack 3 (JEU_3) existe
    c.execute("""
        INSERT OR IGNORE INTO question_packs (id, code, nom, description)
        VALUES (3, 'JEU_3', 'Jeu 3', 'Jeu 3 - Intimité, sensualité et explorations avancées')
    """)

    # Vérification colonne status
    c.execute("PRAGMA table_info(questions)")
    q_col_names = [col[1] for col in c.fetchall()]
    if "status" not in q_col_names:
        c.execute("ALTER TABLE questions ADD COLUMN status TEXT DEFAULT 'validated'")
    
    # Table des réponses
    # axis : 'G', 'V', 'A', 'D', 'P'
    # value : 0 à 9
    c.execute('''
        CREATE TABLE IF NOT EXISTS answers (
            profile_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            axis TEXT NOT NULL,
            value INTEGER NOT NULL,
            is_private INTEGER DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (profile_id, question_id, axis),
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
            FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        )
    ''')
    c.execute("PRAGMA table_info(answers)")
    ans_cols = [col[1] for col in c.fetchall()]
    if "is_private" not in ans_cols:
        c.execute("ALTER TABLE answers ADD COLUMN is_private INTEGER DEFAULT 0")
        conn.commit()

    # Table des explications complémentaires attachées aux réponses d'un membre sur une question
    c.execute('''
        CREATE TABLE IF NOT EXISTS answer_notes (
            profile_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            note TEXT NOT NULL DEFAULT '',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (profile_id, question_id),
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE,
            FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
        )
    ''')
    conn.commit()

    # Table générique de paramètres applicatifs persistants (ex: fournisseur IA, modèle, clé API)
    c.execute('''
        CREATE TABLE IF NOT EXISTS app_settings (
            key TEXT PRIMARY KEY,
            value TEXT,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    # Migration douce des anciens modèles Gemini arrêtés vers le modèle économique actif
    c.execute("""
        UPDATE app_settings
        SET value = 'gemini-3.5-flash-lite', updated_at = CURRENT_TIMESTAMP
        WHERE key = 'ai_model_gemini'
          AND value IN ('gemini-2.0-flash', 'gemini-2.0-flash-lite', 'gemini-1.5-pro', 'gemini-1.5-flash')
    """)
    conn.commit()
    
    # Données d'amorçage (Seed data)
    c.execute('SELECT COUNT(*) as count FROM question_packs')
    if c.fetchone()['count'] == 0:
        c.execute('''
            INSERT INTO question_packs (code, nom, description) VALUES 
            ('STANDARD', 'Jeu Général & Découverte', 'Jeu généraliste pour tester les affinités globales, goûts et modes de vie.'),
            ('RENCONTRE', 'Rencontre & Complicité', 'Jeu orienté relations interpersonnelles, projets de vie et intimité.'),
            ('LUDIQUE', 'Soirées & Amis', 'Jeu léger et divertissant pour animer des groupes ou soirées.')
        ''')
        
        # Récupérer l'id du pack standard
        c.execute("SELECT id FROM question_packs WHERE code = 'STANDARD'")
        pack_std_id = c.fetchone()['id']
        c.execute("SELECT id FROM question_packs WHERE code = 'RENCONTRE'")
        pack_ren_id = c.fetchone()['id']
        
        # Questions de base conformes à Affinity.docx
        seed_questions = [
            # Thématique Activités / Sujet Sport (MULTI)
            (pack_std_id, 0, 1, "Activités", "Sport", "MULTI", "La pratique régulière d'un sport ou d'une activité physique intensive."),
            # Thématique Activités / Sujet Lecture (MULTI)
            (pack_std_id, 0, 1, "Activités", "Lecture", "MULTI", "Prendre du temps pour lire des livres, romans ou essais."),
            # Thématique Activités / Sujet Voyages (MULTI)
            (pack_std_id, 0, 1, "Activités", "Voyages", "MULTI", "Voyager à l'étranger et découvrir de nouvelles cultures."),
            # Thématique Goûts / Sujet Gastronomie (G)
            (pack_std_id, 0, 1, "Goûts", "Gastronomie", "G", "Les expériences culinaires raffinées et la découverte de restaurants insolites."),
            # Thématique Goûts / Sujet Cinéma & Séries (G)
            (pack_std_id, 0, 1, "Goûts", "Cinéma & Séries", "G", "Passer des soirées devant des séries, films ou au cinéma."),
            # Thématique Goûts / Sujet Soirées Festives (G)
            (pack_std_id, 0, 1, "Goûts", "Fêtes & Sorties", "G", "Faire la fête tard le soir, aller en club ou en festivals."),
            # Thématique Comportement / Sujet Organisation (MULTI)
            (pack_std_id, 0, 2, "Comportement", "Organisation", "MULTI", "Prévoir et planifier son emploi du temps à l'avance sans imprévus."),
            # Thématique Comportement / Sujet Spontanéité (G)
            (pack_std_id, 0, 2, "Comportement", "Spontanéité", "G", "Décider d'un voyage ou d'une sortie sur un coup de tête."),
            # Thématique Intimité / Sujet Confidences (MULTI)
            (pack_ren_id, 0, 3, "Relations", "Confidences", "MULTI", "Partager facilement ses émotions profondes et ses vulnérabilités."),
            # Thématique Intimité / Sujet Projets de couple (MULTI)
            (pack_ren_id, 0, 3, "Relations", "Projets Communs", "MULTI", "Construire une vie à deux (emménagement, investissements, vision de famille)."),
            # Thématique Privée / Sujet Indépendance (G)
            (pack_ren_id, 0, 4, "Vie Privée", "Indépendance", "G", "Avoir son propre espace et du temps pour soi sans son partenaire."),
            # Thématique Intime / Sujet Tendresse (MULTI)
            (pack_ren_id, 0, 3, "Sensibilité", "Tendresse", "MULTI", "L'importance des gestes affectueux au quotidien (câlins, attention).")
        ]
        
        c.executemany('''
            INSERT INTO questions (pack_id, cible, classe, thematique, sujet, type, texte)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', seed_questions)

    # Table de suivi des migrations de données idempotentes
    c.execute('''
        CREATE TABLE IF NOT EXISTS app_migrations (
            name TEXT PRIMARY KEY,
            applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Proposition en Espace d'Arbitrage : "Légumes" (type G) + 25 légumes courants rattachés
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_legumes_g_v1'")
    if not c.fetchone():
        c.execute("""
            SELECT id FROM questions
            WHERE LOWER(TRIM(texte)) = 'légumes' AND UPPER(type) = 'G'
            LIMIT 1
        """)
        existing_legumes = c.fetchone()
        if existing_legumes:
            parent_legumes_id = existing_legumes["id"]
        else:
            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (3, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', 'Légumes', 2, 3, 'pending_review', 0)
            """)
            parent_legumes_id = c.lastrowid

            legumes_attaches = [
                "Tomates",
                "Carottes",
                "Pommes de terre",
                "Oignons",
                "Ail",
                "Échalotes",
                "Courgettes",
                "Aubergines",
                "Poivrons",
                "Concombres",
                "Salades (laitue, mâche, roquette...)",
                "Haricots verts",
                "Petits pois",
                "Épinards",
                "Brocolis",
                "Choux-fleurs",
                "Choux (blanc, rouge, de Bruxelles...)",
                "Poireaux",
                "Navets",
                "Radis",
                "Artichauts",
                "Asperges",
                "Courges (potiron, butternut...)",
                "Avocats",
                "Betteraves"
            ]
            c.executemany("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (2, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', ?)
            """, [(nom, parent_legumes_id) for nom in legumes_attaches])

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_legumes_g_v1')")
        conn.commit()

    # Proposition en Espace d'Arbitrage : "Fruits" (type G, Jeu 1) + 25 fruits courants rattachés
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_fruits_g_v1'")
    if not c.fetchone():
        c.execute("""
            SELECT id FROM questions
            WHERE LOWER(TRIM(texte)) = 'fruits' AND UPPER(type) = 'G'
            LIMIT 1
        """)
        existing_fruits = c.fetchone()
        if existing_fruits:
            parent_fruits_id = existing_fruits["id"]
        else:
            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (1, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', 'Fruits', 2, 3, 'pending_review', 0)
            """)
            parent_fruits_id = c.lastrowid

            fruits_attaches = [
                "Pommes",
                "Poires",
                "Bananes",
                "Oranges",
                "Clémentines / Mandarines",
                "Citrons",
                "Pamplemousses",
                "Fraises",
                "Framboises",
                "Cerises",
                "Myrtilles",
                "Raisins",
                "Pêches",
                "Nectarines / Brugnons",
                "Abricots",
                "Prunes",
                "Melons",
                "Pastèques",
                "Kiwis",
                "Ananas",
                "Mangues",
                "Fruits de la passion",
                "Figues",
                "Grenades",
                "Noix de coco"
            ]
            c.executemany("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (2, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', ?)
            """, [(nom, parent_fruits_id) for nom in fruits_attaches])

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_fruits_g_v1')")
        conn.commit()

    # Propositions en Espace d'Arbitrage : Viandes, Poisson, Crustacés, Coquillages, Fromages et autres aliments (Type G, Classe 1)
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_alimentation_g_v1'")
    if not c.fetchone():
        alimentation_groups = [
            (
                "Viandes rouges & Gibier",
                [
                    "Bœuf (steaks, entrecôte, bavette...)",
                    "Veau (escalope, blanquette, rôti...)",
                    "Agneau (gigot, côtelettes, souris...)",
                    "Mouton",
                    "Porc (côtes, filet mignon, rôti...)",
                    "Cheval",
                    "Lapin",
                    "Chevreuil / Cerf",
                    "Sanglier",
                    "Lièvre / Faisan",
                    "Tartare / Viande crue"
                ]
            ),
            (
                "Volailles",
                [
                    "Poulet",
                    "Dinde",
                    "Canard (magret, confit...)",
                    "Pintade",
                    "Caille",
                    "Pigeon",
                    "Oie",
                    "Chapon"
                ]
            ),
            (
                "Charcuterie",
                [
                    "Jambon blanc",
                    "Jambon cru / sec (Parme, Bayonne, Serrano...)",
                    "Saucisson sec",
                    "Chorizo",
                    "Pâtés & Terrines",
                    "Rillettes",
                    "Boudin blanc",
                    "Boudin noir",
                    "Lardons / Bacon",
                    "Merguez / Chipolatas",
                    "Rosette / Mortadelle",
                    "Coppa / Pancetta"
                ]
            ),
            (
                "Abats",
                [
                    "Foie gras",
                    "Foie (veau, volaille, génisse...)",
                    "Ris de veau",
                    "Rognons",
                    "Tripes",
                    "Andouillette",
                    "Langue (bœuf, porc...)",
                    "Gésiers",
                    "Cœur",
                    "Cervelle"
                ]
            ),
            (
                "Poisson",
                [
                    "Saumon",
                    "Thon",
                    "Cabillaud / Morue",
                    "Sole",
                    "Bar (Loup)",
                    "Dorade",
                    "Truite",
                    "Maquereau",
                    "Sardine",
                    "Anchois",
                    "Hareng",
                    "Lieu / Colin",
                    "Lotte",
                    "Turbot",
                    "Raie",
                    "Espadon",
                    "Rouget",
                    "Poisson pané",
                    "Poisson fumé (saumon, truite, haddock...)",
                    "Poisson cru (sushis, sashimis, ceviche...)"
                ]
            ),
            (
                "Crustacés",
                [
                    "Crevettes roses / grises",
                    "Gambas",
                    "Langoustines",
                    "Homard",
                    "Langouste",
                    "Crabe / Tourteau",
                    "Araignée de mer",
                    "Écrevisses"
                ]
            ),
            (
                "Coquillages & Mollusques",
                [
                    "Huîtres",
                    "Moules",
                    "Coquilles Saint-Jacques",
                    "Pétoncles",
                    "Palourdes",
                    "Bulots",
                    "Bigorneaux",
                    "Praires / Amandes de mer",
                    "Couteaux",
                    "Calamars / Encornets",
                    "Poulpe",
                    "Seiche"
                ]
            ),
            (
                "Fromages à pâte molle (croûte fleurie ou lavée)",
                [
                    "Camembert",
                    "Brie",
                    "Coulommiers",
                    "Mont d’Or",
                    "Époisses",
                    "Maroilles",
                    "Munster",
                    "Livarot",
                    "Pont-l’Évêque",
                    "Chaource",
                    "Neufchâtel"
                ]
            ),
            (
                "Fromages à pâte pressée (cuite ou non cuite)",
                [
                    "Comté",
                    "Emmental / Gruyère",
                    "Beaufort",
                    "Abondance",
                    "Cantal",
                    "Saint-Nectaire",
                    "Reblochon",
                    "Raclette",
                    "Tomme de Savoie",
                    "Mimolette",
                    "Gouda / Edam",
                    "Cheddar",
                    "Parmesan / Grana Padano",
                    "Ossau-Iraty (brebis)"
                ]
            ),
            (
                "Fromages à pâte persillée (Bleus)",
                [
                    "Roquefort",
                    "Bleu d’Auvergne",
                    "Fourme d’Ambert",
                    "Gorgonzola",
                    "Bleu de Bresse",
                    "Bleu des Causses",
                    "Stilton"
                ]
            ),
            (
                "Fromages de chèvre",
                [
                    "Crottin de Chavignol",
                    "Sainte-Maure-de-Touraine",
                    "Rocamadour",
                    "Pélardon",
                    "Bûche de chèvre",
                    "Pouligny-Saint-Pierre",
                    "Valençay",
                    "Picodon",
                    "Chabichou du Poitou",
                    "Tome de chèvre"
                ]
            ),
            (
                "Fromages frais",
                [
                    "Chèvre frais (chèvre)",
                    "Fromage frais nature (vache)",
                    "Fromage frais aux herbes / ail & fines herbes (vache)",
                    "Fromage blanc / Faisselle (vache)",
                    "Petit-suisse (vache)",
                    "Mozzarella (bufflonne ou vache)",
                    "Burrata (bufflonne ou vache)",
                    "Ricotta (brebis ou vache)",
                    "Brousse / Brocciu (brebis ou chèvre)",
                    "Feta (brebis et chèvre)",
                    "Mascarpone (vache)",
                    "Cream cheese / Saint-Morêt (vache)"
                ]
            ),
            (
                "Féculents, Pâtes & Céréales",
                [
                    "Pâtes (spaghetti, penne, tagliatelles...)",
                    "Riz (basmati, thaï, risotto...)",
                    "Pain / Baguette",
                    "Semoule / Couscous",
                    "Quinoa",
                    "Boulgour",
                    "Lentilles",
                    "Pois chiches",
                    "Haricots secs (blancs, rouges)",
                    "Polenta",
                    "Gnocchis"
                ]
            ),
            (
                "Œufs & Produits laitiers",
                [
                    "Œufs au plat",
                    "Œufs à la coque / mollets",
                    "Œufs durs",
                    "Œufs brouillés / Omelette",
                    "Yaourts nature",
                    "Yaourts aux fruits",
                    "Crème fraîche",
                    "Beurre doux",
                    "Beurre demi-sel"
                ]
            ),
            (
                "Desserts",
                [
                    "Tiramisu",
                    "Crème brûlée",
                    "Mousse au chocolat",
                    "Île flottante",
                    "Panna cotta",
                    "Crème caramel / Flan",
                    "Riz au lait",
                    "Compotes de fruits",
                    "Salade de fruits",
                    "Crêpes / Gaufres",
                    "Glaces & Sorbets",
                    "Profiteroles"
                ]
            ),
            (
                "Pâtisseries",
                [
                    "Tarte aux fruits (fraises, pommes, citron...)",
                    "Tarte au chocolat",
                    "Éclairs / Religieuses",
                    "Paris-Brest",
                    "Mille-feuille",
                    "Opéra / Forêt-Noire",
                    "Saint-Honoré",
                    "Macarons",
                    "Financiers / Madeleines",
                    "Canelés",
                    "Fondant / Moelleux au chocolat",
                    "Cheesecake"
                ]
            ),
            (
                "Douceurs",
                [
                    "Chocolat noir",
                    "Chocolat au lait",
                    "Chocolat blanc",
                    "Pralines / Truffes au chocolat",
                    "Miel",
                    "Confitures",
                    "Pâte à tartiner",
                    "Caramel / Caramels",
                    "Nougat / Calissons",
                    "Bonbons gélifiés / acidulés",
                    "Réglisse",
                    "Pâtes de fruits"
                ]
            ),
            (
                "Épices, Herbes & Condiments",
                [
                    "Piment / Plats très épicés",
                    "Curry",
                    "Poivre",
                    "Moutarde",
                    "Mayonnaise",
                    "Ketchup",
                    "Cornichons / Câpres",
                    "Huile d’olive",
                    "Vinaigre balsamique",
                    "Coriandre fraîche",
                    "Basilic",
                    "Persil / Ciboulette",
                    "Menthe",
                    "Cannelle",
                    "Gingembre"
                ]
            ),
            (
                "Cuisines du monde",
                [
                    "Cuisine française traditionnelle",
                    "Cuisine italienne",
                    "Cuisine espagnole",
                    "Cuisine japonaise",
                    "Cuisine chinoise",
                    "Cuisine thaïlandaise",
                    "Cuisine indienne",
                    "Cuisine libanaise / méditerranéenne",
                    "Cuisine maghrébine",
                    "Cuisine mexicaine"
                ]
            )
        ]

        for main_title, attached_items in alimentation_groups:
            c.execute("""
                SELECT id FROM questions
                WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G'
                LIMIT 1
            """, (main_title,))
            existing_parent = c.fetchone()
            if existing_parent:
                continue

            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (1, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', 0)
            """, (main_title,))
            parent_id = c.lastrowid

            c.executemany("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (2, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', ?)
            """, [(nom, parent_id) for nom in attached_items])

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_alimentation_g_v1')")
        conn.commit()

    # Séparation Charcuterie / Abats et Fromages de chèvre / Fromages frais sur les bases ayant déjà appliqué v1
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_alimentation_g_v2_split'")
    if not c.fetchone():
        for old_title in ("Charcuterie & Abats", "Fromages de chèvre & Fromages frais"):
            c.execute(
                "SELECT id FROM questions WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G'",
                (old_title,)
            )
            old_parents = [r["id"] for r in c.fetchall()]
            for opid in old_parents:
                c.execute("DELETE FROM questions WHERE n_quest_lie = ? AND id != ?", (opid, opid))
                c.execute("DELETE FROM questions WHERE id = ?", (opid,))

        split_groups = [
            (
                "Charcuterie",
                [
                    "Jambon blanc",
                    "Jambon cru / sec (Parme, Bayonne, Serrano...)",
                    "Saucisson sec",
                    "Chorizo",
                    "Pâtés & Terrines",
                    "Rillettes",
                    "Boudin blanc",
                    "Boudin noir",
                    "Lardons / Bacon",
                    "Merguez / Chipolatas",
                    "Rosette / Mortadelle",
                    "Coppa / Pancetta"
                ]
            ),
            (
                "Abats",
                [
                    "Foie gras",
                    "Foie (veau, volaille, génisse...)",
                    "Ris de veau",
                    "Rognons",
                    "Tripes",
                    "Andouillette",
                    "Langue (bœuf, porc...)",
                    "Gésiers",
                    "Cœur",
                    "Cervelle"
                ]
            ),
            (
                "Fromages de chèvre",
                [
                    "Crottin de Chavignol",
                    "Sainte-Maure-de-Touraine",
                    "Rocamadour",
                    "Pélardon",
                    "Bûche de chèvre",
                    "Pouligny-Saint-Pierre",
                    "Valençay",
                    "Picodon",
                    "Chabichou du Poitou",
                    "Tome de chèvre"
                ]
            ),
            (
                "Fromages frais",
                [
                    "Chèvre frais (chèvre)",
                    "Fromage frais nature (vache)",
                    "Fromage frais aux herbes / ail & fines herbes (vache)",
                    "Fromage blanc / Faisselle (vache)",
                    "Petit-suisse (vache)",
                    "Mozzarella (bufflonne ou vache)",
                    "Burrata (bufflonne ou vache)",
                    "Ricotta (brebis ou vache)",
                    "Brousse / Brocciu (brebis ou chèvre)",
                    "Feta (brebis et chèvre)",
                    "Mascarpone (vache)",
                    "Cream cheese / Saint-Morêt (vache)"
                ]
            )
        ]

        for main_title, attached_items in split_groups:
            c.execute("""
                SELECT id FROM questions
                WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G'
                LIMIT 1
            """, (main_title,))
            if c.fetchone():
                continue
            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (1, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', 0)
            """, (main_title,))
            parent_id = c.lastrowid
            c.executemany("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (2, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', ?)
            """, [(nom, parent_id) for nom in attached_items])

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_alimentation_g_v2_split')")
        conn.commit()

    # Séparation Desserts / Pâtisseries / Douceurs
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_alimentation_g_v3_desserts'")
    if not c.fetchone():
        c.execute(
            "SELECT id FROM questions WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G'",
            ("Desserts, Pâtisseries & Douceurs",)
        )
        for opid_row in c.fetchall():
            opid = opid_row["id"]
            c.execute("DELETE FROM questions WHERE n_quest_lie = ? AND id != ?", (opid, opid))
            c.execute("DELETE FROM questions WHERE id = ?", (opid,))

        dessert_split_groups = [
            (
                "Desserts",
                [
                    "Tiramisu",
                    "Crème brûlée",
                    "Mousse au chocolat",
                    "Île flottante",
                    "Panna cotta",
                    "Crème caramel / Flan",
                    "Riz au lait",
                    "Compotes de fruits",
                    "Salade de fruits",
                    "Crêpes / Gaufres",
                    "Glaces & Sorbets",
                    "Profiteroles"
                ]
            ),
            (
                "Pâtisseries",
                [
                    "Tarte aux fruits (fraises, pommes, citron...)",
                    "Tarte au chocolat",
                    "Éclairs / Religieuses",
                    "Paris-Brest",
                    "Mille-feuille",
                    "Opéra / Forêt-Noire",
                    "Saint-Honoré",
                    "Macarons",
                    "Financiers / Madeleines",
                    "Canelés",
                    "Fondant / Moelleux au chocolat",
                    "Cheesecake"
                ]
            ),
            (
                "Douceurs",
                [
                    "Chocolat noir",
                    "Chocolat au lait",
                    "Chocolat blanc",
                    "Pralines / Truffes au chocolat",
                    "Miel",
                    "Confitures",
                    "Pâte à tartiner",
                    "Caramel / Caramels",
                    "Nougat / Calissons",
                    "Bonbons gélifiés / acidulés",
                    "Réglisse",
                    "Pâtes de fruits"
                ]
            )
        ]

        for main_title, attached_items in dessert_split_groups:
            c.execute("""
                SELECT id FROM questions
                WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G'
                LIMIT 1
            """, (main_title,))
            if c.fetchone():
                continue
            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (1, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', 0)
            """, (main_title,))
            parent_id = c.lastrowid
            c.executemany("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (2, 0, 1, 'Goûts', 'Alimentation & Cuisine', 'G', ?, 2, 3, 'pending_review', ?)
            """, [(nom, parent_id) for nom in attached_items])

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_alimentation_g_v3_desserts')")
        conn.commit()

    # Propositions en Espace d'Arbitrage : Boissons sans alcool et Alcools détaillés par élément (Type G, Classe 1)
    boissons_detail_groups = [
        (
            "Café",
            [
                "Expresso / Ristretto",
                "Café allongé / Americano",
                "Cappuccino",
                "Café latte / Café au lait",
                "Macchiato",
                "Café glacé",
                "Café décaféiné",
                "Café filtre"
            ]
        ),
        (
            "Thé",
            [
                "Thé noir",
                "Thé vert",
                "Thé blanc",
                "Thé Oolong",
                "Thé Matcha",
                "Thé glacé",
                "Thé aromatisé (Earl Grey, jasmin, fruits rouges...)",
                "Thé fumé"
            ]
        ),
        (
            "Infusions",
            [
                "Verveine",
                "Camomille",
                "Menthe poivrée",
                "Tilleul",
                "Rooibos",
                "Infusion aux fruits rouges / agrumes",
                "Infusion gingembre / citron"
            ]
        ),
        (
            "Chocolat chaud",
            [
                "Chocolat chaud classique",
                "Chocolat chaud viennois (chantilly)",
                "Chocolat chaud épicé / cannelle"
            ]
        ),
        (
            "Eau",
            [
                "Eau plate",
                "Eau légèrement pétillante",
                "Eau gazeuse / fortement pétillante",
                "Eau aromatisée"
            ]
        ),
        (
            "Sodas",
            [
                "Cola",
                "Limonade",
                "Citronnade",
                "Tonic",
                "Orangeade",
                "Ginger beer",
                "Ginger ale",
                "Sodas sans sucre (Zéro / Light)"
            ]
        ),
        (
            "Jus de fruits",
            [
                "Jus d’orange",
                "Jus de pomme",
                "Jus d’ananas",
                "Jus de pamplemousse",
                "Jus de raisin",
                "Jus multifruits",
                "Jus de tomate",
                "Smoothies aux fruits"
            ]
        ),
        (
            "Lait",
            [
                "Lait entier",
                "Lait demi-écrémé",
                "Lait écrémé",
                "Lait aromatisé (chocolat, vanille, fraise...)",
                "Milkshakes"
            ]
        ),
        (
            "Boissons végétales",
            [
                "Boisson à l’amande",
                "Boisson à l’avoine",
                "Boisson au soja",
                "Boisson à la coco",
                "Boisson au riz",
                "Boisson à la noisette"
            ]
        ),
        (
            "Cocktails sans alcool (Mocktails)",
            [
                "Virgin Mojito",
                "Virgin Piña Colada",
                "Virgin Spritz",
                "Shirley Temple",
                "Bora Bora",
                "Diabolo (menthe, grenadine, fraise...)"
            ]
        ),
        (
            "Vin rouge",
            [
                "Vin rouge léger et fruité (Pinot noir, Beaujolais...)",
                "Vin rouge souple et rond (Merlot, Côtes-du-Rhône...)",
                "Vin rouge corsé et tannique (Bordeaux, Syrah, Malbec...)",
                "Vin chaud"
            ]
        ),
        (
            "Vin blanc",
            [
                "Vin blanc sec et vif (Sauvignon, Chablis, Sancerre...)",
                "Vin blanc sec et aromatique (Gewurztraminer, Viognier...)",
                "Vin blanc demi-sec",
                "Vin blanc moelleux / liquoreux (Sauternes, Monbazillac...)"
            ]
        ),
        (
            "Vin rosé",
            [
                "Rosé sec (Provence, Tavel...)",
                "Rosé fruité / demi-sec (Anjou...)",
                "Rosé pamplemousse / aromatisé"
            ]
        ),
        (
            "Champagne",
            [
                "Champagne brut",
                "Champagne rosé",
                "Champagne demi-sec",
                "Crémant",
                "Prosecco",
                "Cava"
            ]
        ),
        (
            "Bière",
            [
                "Bière blonde",
                "Bière blanche",
                "Bière ambrée / rousse",
                "Bière brune / Stout",
                "Bière IPA",
                "Bière triple / d’abbaye",
                "Bière aromatisée / fruitée",
                "Bière sans alcool"
            ]
        ),
        (
            "Cidre",
            [
                "Cidre doux",
                "Cidre demi-sec",
                "Cidre brut",
                "Cidre rosé",
                "Poiré"
            ]
        ),
        (
            "Pastis",
            [
                "Pastis",
                "Ricard",
                "Ouzo",
                "Sambuca",
                "Absinthe"
            ]
        ),
        (
            "Whisky",
            [
                "Scotch whisky (Single Malt / Blend)",
                "Whisky tourbé",
                "Whisky irlandais",
                "Whisky japonais",
                "Bourbon",
                "Rye whisky"
            ]
        ),
        (
            "Rhum",
            [
                "Rhum blanc agricole",
                "Rhum ambré",
                "Rhum vieux / hors d’âge",
                "Rhum épicé",
                "Rhum arrangé"
            ]
        ),
        (
            "Gin",
            [
                "Gin London Dry",
                "Gin aromatique / botanique",
                "Gin rosé / fruité"
            ]
        ),
        (
            "Vodka",
            [
                "Vodka nature",
                "Vodka aromatisée (citron, fruits...)"
            ]
        ),
        (
            "Tequila",
            [
                "Tequila blanco",
                "Tequila reposado",
                "Tequila añejo",
                "Mezcal"
            ]
        ),
        (
            "Apéritifs",
            [
                "Kir / Kir royal",
                "Spritz (Aperol, Campari...)",
                "Martini / Vermouth",
                "Porto",
                "Pineau des Charentes",
                "Floc de Gascogne",
                "Muscat",
                "Suze / Gentiane"
            ]
        ),
        (
            "Eaux-de-vie",
            [
                "Cognac",
                "Armagnac",
                "Calvados",
                "Eau-de-vie de fruits (poire, mirabelle...)",
                "Kirsch",
                "Grappa",
                "Marc"
            ]
        ),
        (
            "Liqueurs",
            [
                "Limoncello",
                "Amaretto",
                "Get 27 / Get 31",
                "Baileys / Crème de whisky",
                "Cointreau / Grand Marnier",
                "Chartreuse",
                "Génépi",
                "Crème de cassis / mûre / pêche"
            ]
        ),
        (
            "Cocktails",
            [
                "Mojito",
                "Ti’ Punch",
                "Caïpirinha",
                "Piña Colada",
                "Margarita",
                "Daiquiri",
                "Cosmopolitan",
                "Gin Tonic",
                "Moscow Mule",
                "Negroni",
                "Old Fashioned",
                "Bloody Mary",
                "Espresso Martini",
                "Cuba Libre"
            ]
        )
    ]

    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_boissons_g_v2_detail'")
    if not c.fetchone():
        old_boissons_titles = [
            "Boissons chaudes",
            "Eaux & Boissons fraîches / Sodas",
            "Jus de fruits, Smoothies & Boissons lactées",
            "Vins",
            "Bières & Cidres",
            "Apéritifs & Anisés",
            "Spiritueux & Alcools forts",
            "Digestifs & Liqueurs",
            "Cocktails alcoolisés"
        ]
        for old_title in old_boissons_titles:
            c.execute(
                "SELECT id FROM questions WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G' AND sujet = 'Boissons & Alcools'",
                (old_title,)
            )
            for opid_row in c.fetchall():
                opid = opid_row["id"]
                c.execute("DELETE FROM questions WHERE n_quest_lie = ? AND id != ?", (opid, opid))
                c.execute("DELETE FROM questions WHERE id = ?", (opid,))

        for main_title, attached_items in boissons_detail_groups:
            c.execute("""
                SELECT id FROM questions
                WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G' AND sujet = 'Boissons & Alcools'
                LIMIT 1
            """, (main_title,))
            if c.fetchone():
                continue
            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (1, 0, 1, 'Goûts', 'Boissons & Alcools', 'G', ?, 2, 2, 'pending_review', 0)
            """, (main_title,))
            parent_id = c.lastrowid
            c.executemany("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (2, 0, 1, 'Goûts', 'Boissons & Alcools', 'G', ?, 2, 2, 'pending_review', ?)
            """, [(nom, parent_id) for nom in attached_items])

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_boissons_g_v1')")
        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_boissons_g_v2_detail')")
        conn.commit()

    # Propositions en Espace d'Arbitrage : Culture & Médias détaillés par élément (Type G, Classe 1)
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_culture_g_v1'")
    if not c.fetchone():
        culture_groups = [
            (
                "Musique",
                [
                    "Pop",
                    "Rock",
                    "Variété française",
                    "Chanson française à texte",
                    "Jazz",
                    "Blues",
                    "Soul / R&B",
                    "Funk",
                    "Musique classique",
                    "Opéra",
                    "Rap / Hip-hop",
                    "Électro / Techno / House",
                    "Reggae",
                    "Metal / Hard rock",
                    "Musiques du monde / Latino"
                ]
            ),
            (
                "Cinéma",
                [
                    "Comédie",
                    "Drame",
                    "Thriller / Polar",
                    "Film d’action / Aventure",
                    "Science-fiction",
                    "Fantastique / Fantasy",
                    "Film d’horreur / Épouvante",
                    "Film romantique",
                    "Film historique / Biopic",
                    "Animation / Dessins animés",
                    "Documentaire",
                    "Cinéma d’auteur",
                    "Comédie musicale"
                ]
            ),
            (
                "Séries",
                [
                    "Séries policières / Polar",
                    "Séries dramatiques",
                    "Séries comiques / Sitcoms",
                    "Séries de science-fiction",
                    "Séries fantastiques / Fantasy",
                    "Séries historiques",
                    "Séries médicales / judiciaires",
                    "Mini-séries",
                    "Séries d’animation adultes",
                    "Séries documentaires"
                ]
            ),
            (
                "Littérature",
                [
                    "Romans contemporains",
                    "Romans policiers / Thrillers",
                    "Romans historiques",
                    "Romans d’amour / Romance",
                    "Science-fiction littéraire",
                    "Fantasy",
                    "Biographies & Mémoires",
                    "Essais & Philosophie",
                    "Poésie",
                    "Nouvelles",
                    "Livres pratiques / Développement personnel"
                ]
            ),
            (
                "Bandes dessinées",
                [
                    "BD franco-belge classique",
                    "Romans graphiques",
                    "Comics américains",
                    "BD d’humour"
                ]
            ),
            (
                "Mangas",
                [
                    "Shōnen",
                    "Seinen",
                    "Shōjo",
                    "Webtoons"
                ]
            ),
            (
                "Théâtre",
                [
                    "Théâtre classique",
                    "Théâtre contemporain",
                    "Comédie de boulevard",
                    "One-man-show / Stand-up",
                    "Café-théâtre",
                    "Improvisation théâtrale"
                ]
            ),
            (
                "Musées",
                [
                    "Beaux-Arts / Peinture classique",
                    "Art moderne & contemporain",
                    "Musées d’histoire & archéologie",
                    "Musées des sciences & techniques",
                    "Expositions de photographie",
                    "Sculpture"
                ]
            ),
            (
                "Danse",
                [
                    "Danse classique / Ballet",
                    "Danse contemporaine",
                    "Salsa / Bachata / Danses latines",
                    "Tango",
                    "Rock / Swing",
                    "Hip-hop / Street dance"
                ]
            ),
            (
                "Concerts",
                [
                    "Concerts en grande salle / Zénith",
                    "Petites salles intimistes",
                    "Festivals en plein air",
                    "Concerts symphoniques / Philharmoniques",
                    "Concerts acoustiques / Unplugged"
                ]
            ),
            (
                "Podcasts",
                [
                    "Podcasts d’actualité & société",
                    "Podcasts d’histoire & culture",
                    "Podcasts scientifiques",
                    "Podcasts d’humour",
                    "Podcasts faits divers (True crime)",
                    "Podcasts de développement personnel"
                ]
            ),
            (
                "Radio",
                [
                    "Radios musicales",
                    "Radios d’information & débats",
                    "Radios culturelles",
                    "Libre antenne / Divertissement"
                ]
            ),
            (
                "Presse",
                [
                    "Presse quotidienne nationale",
                    "Presse régionale / locale",
                    "Magazines culturels",
                    "Presse scientifique",
                    "Presse économique",
                    "Presse people"
                ]
            ),
            (
                "Télévision",
                [
                    "Journaux télévisés & débats",
                    "Documentaires & reportages",
                    "Jeux télévisés",
                    "Émissions culturelles",
                    "Émissions culinaires",
                    "Téléréalité",
                    "Retransmissions sportives"
                ]
            ),
            (
                "Jeux vidéo",
                [
                    "Jeux d’aventure / Action",
                    "Jeux de rôle (RPG)",
                    "Jeux de stratégie / Gestion",
                    "Jeux de simulation",
                    "Jeux de sport / Course",
                    "Jeux de réflexion / Puzzle",
                    "Jeux multijoueurs en ligne"
                ]
            )
        ]

        for main_title, attached_items in culture_groups:
            c.execute("""
                SELECT id FROM questions
                WHERE LOWER(TRIM(texte)) = LOWER(TRIM(?)) AND UPPER(type) = 'G' AND sujet = 'Culture & Médias'
                LIMIT 1
            """, (main_title,))
            if c.fetchone():
                continue
            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (1, 0, 1, 'Goûts', 'Culture & Médias', 'G', ?, 2, 4, 'pending_review', 0)
            """, (main_title,))
            parent_id = c.lastrowid
            c.executemany("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (2, 0, 1, 'Goûts', 'Culture & Médias', 'G', ?, 2, 4, 'pending_review', ?)
            """, [(nom, parent_id) for nom in attached_items])

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_culture_g_v1')")
        conn.commit()

    # Suppression du sujet "Tabac"
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'remove_subject_tabac_v1'")
    if not c.fetchone():
        c.execute("SELECT id FROM questions WHERE LOWER(TRIM(sujet)) = 'tabac'")
        tabac_qids = [r["id"] for r in c.fetchall()]
        for tqid in tabac_qids:
            c.execute("DELETE FROM answers WHERE question_id = ?", (tqid,))
            c.execute("DELETE FROM questions WHERE n_quest_lie = ? AND id != ?", (tqid, tqid))
            c.execute("DELETE FROM questions WHERE id = ?", (tqid,))
        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('remove_subject_tabac_v1')")
        conn.commit()

    # Réaffectation des questions entre Classe 4 (Privées) et Classe 5 (A caractère sexuel) :
    # - Classe 5 : questions concernant directement les rapports sexuels (ou actes sexuels mutuels)
    # - Classe 4 : questions intimes/privées ne concernant pas les rapports sexuels
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'reclassify_classe_4_5_rapports_sexuels_v1'")
    if not c.fetchone():
        ids_to_class_5 = [
            40103, 40104, 40106, 40107, 40108, 40110,
            91118, 91130, 91131, 91132, 91133,
            92130, 92131, 92132, 92133, 92134,
            1001005, 1001052, 1001053, 1001054,
            1001061, 1001062, 1001075
        ]
        ids_to_class_4 = [
            50109, 50110, 91115, 92112, 92113,
            1000992, 1000993, 1000994, 1001050, 1001051
        ]
        c.execute(
            f"UPDATE questions SET classe = 5 WHERE classe = 4 AND id IN ({','.join('?' for _ in ids_to_class_5)})",
            ids_to_class_5
        )
        c.execute(
            f"UPDATE questions SET classe = 4 WHERE classe = 5 AND id IN ({','.join('?' for _ in ids_to_class_4)})",
            ids_to_class_4
        )
        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('reclassify_classe_4_5_rapports_sexuels_v1')")
        conn.commit()

    # Bascule des questions du Jeu 3 (pack_id = 3) vers le Jeu 1 (pack_id = 1)
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'move_pack_3_questions_to_pack_1_v1'")
    if not c.fetchone():
        c.execute("UPDATE questions SET pack_id = 1 WHERE pack_id = 3")
        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('move_pack_3_questions_to_pack_1_v1')")
        conn.commit()

    # Audit qualité : suppression doublons sans réponse, harmonisation des classes/regroupements, coquilles et n_thema/n_sujet
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'audit_cleanup_bank_consistency_v1'")
    if not c.fetchone():
        # 1. Levée du doublon exact "Pastis" (#1000564 parent vs #1000565 enfant ayant des réponses)
        c.execute("UPDATE questions SET texte = 'Pastis de Marseille / artisanal' WHERE id = 1000565 AND LOWER(TRIM(texte)) = 'pastis'")

        # 2. Suppression de deux doublons stricts sans aucune réponse utilisateur
        for dup_id in (1001003, 1001035):
            c.execute("SELECT COUNT(*) as cnt FROM answers WHERE question_id = ?", (dup_id,))
            if c.fetchone()["cnt"] == 0:
                c.execute("DELETE FROM questions WHERE id = ?", (dup_id,))

        # 3. Harmonisation de classe : nudité (#1001081) -> C3, rapports hétérosexuels (#91120..#91123) -> C5
        c.execute("UPDATE questions SET classe = 3 WHERE id = 1001081 AND classe = 2")
        c.execute("UPDATE questions SET classe = 5 WHERE id IN (91120, 91121, 91122, 91123) AND classe = 3")

        # 4. Corrections orthographiques ciblées
        typo_fixes = [
            (92001, "Un(e) partenaire en surpoids"),
            (92120, "Un(e) partenaire plus âgé(e) (Diff. > 5 ans)"),
            (91133, "Rapports homosexuels avec une personne d'origine asiatique"),
            (92130, "Coucher avec un(e) autre"),
            (41130, "Aller au théâtre"),
            (42200, "Regarder des séries télévisées"),
            (42400, "Regarder du sport à la télévision"),
            (61111, "Vacances sur la Côte d'Azur"),
            (61164, "Vacances en Polynésie française"),
            (44150, "Se baigner en collectivité sans vêtement"),
            (44160, "Se baigner en couple sans vêtement"),
            (44170, "Se baigner sans vêtement avec une personne de même sexe"),
            (45111, "Se faire masser en conservant ses vêtements par une personne de même sexe"),
            (45112, "Se faire masser en sous-vêtements par une personne de même sexe"),
            (45113, "Se faire masser sans vêtement par une personne de même sexe"),
            (45121, "Se faire masser en conservant ses vêtements par une personne de sexe opposé"),
            (45122, "Se faire masser en sous-vêtements par une personne de sexe opposé"),
            (45123, "Se faire masser sans vêtement par une personne de sexe opposé"),
            (45212, "Masser une personne de même sexe en sous-vêtements"),
            (45213, "Masser une personne de même sexe sans vêtements"),
            (45222, "Masser une personne de sexe opposé en sous-vêtements"),
            (45223, "Masser une personne de sexe opposé sans vêtements"),
        ]
        for qid_fix, new_txt in typo_fixes:
            c.execute("UPDATE questions SET texte = ? WHERE id = ?", (new_txt, qid_fix))

        # 5. Harmonisation des identifiants canoniques (n_thema, n_sujet) par (thematique, sujet)
        canonical_codes = [
            ("Activités", "Tâches domestiques", 3, 1),
            ("Activités", "Plein air & Nature", 4, 2),
            ("Activités", "Pratique sportive", 4, 3),
            ("Comportement", "Caractère & Émotions", 2, 1),
            ("Comportement", "Style de vie & Quotidien", 2, 2),
            ("Comportement", "Vestimentaire", 2, 4),
            ("Comportement", "Argent & Finances", 2, 5),
            ("Comportement", "Vie de couple & Relations", 2, 6),
            ("Divertissements & Loisirs", "Événements & Sorties", 4, 1),
            ("Divertissements & Loisirs", "Médias & Lecture", 4, 2),
            ("Divertissements & Loisirs", "Baignade", 4, 4),
            ("Divertissements & Loisirs", "Relaxation", 4, 5),
            ("Divertissements & Loisirs", "Vacances & Voyages", 4, 6),
            ("Goûts", "Boissons & Alcools", 2, 2),
            ("Goûts", "Alimentation & Cuisine", 2, 3),
            ("Goûts", "Culture & Médias", 2, 4),
            ("Sexualité", "Pratiques & Sensualité", 9, 1),
            ("Sexualité", "Partenaires", 9, 2),
            ("Sexualité", "Fantasmes", 9, 3),
        ]
        for th_val, suj_val, nt_val, ns_val in canonical_codes:
            c.execute(
                "UPDATE questions SET n_thema = ?, n_sujet = ? WHERE thematique = ? AND sujet = ?",
                (nt_val, ns_val, th_val, suj_val)
            )

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('audit_cleanup_bank_consistency_v1')")
        conn.commit()

    # Propositions en Espace d'Arbitrage : complétion atomique des Jeux 1 & 2 (1 seul élément par question, sans "et"/"ou", rattachées à l'existant lorsque pertinent)
    c.execute("SELECT 1 FROM app_migrations WHERE name = 'seed_arbitrage_complete_bank_j1_j2_v2'")
    if not c.fetchone():
        import unicodedata, re as _re_norm

        # Nettoyer les anciennes propositions non arbitrées de v1 avant réinjection propre v2
        c.execute("DELETE FROM questions WHERE status = 'pending_review'")

        def _norm_q_txt(s):
            s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode("ascii").lower()
            return " ".join(_re_norm.sub(r"[^a-z0-9 ]+", " ", s).split())

        existing_norm_texts = {
            _norm_q_txt(r["texte"])
            for r in c.execute("SELECT texte FROM questions").fetchall()
            if r["texte"]
        }

        def _insert_arbitrage_q(pack_id, cible, classe, thematique, sujet, qtype, texte, n_thema, n_sujet, n_quest_lie=0):
            ntxt = _norm_q_txt(texte)
            if not ntxt or ntxt in existing_norm_texts:
                return None
            c.execute("""
                INSERT INTO questions (
                    pack_id, cible, classe, thematique, sujet, type, texte,
                    n_thema, n_sujet, status, n_quest_lie
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review', ?)
            """, (pack_id, cible, classe, thematique, sujet, qtype, texte, n_thema, n_sujet, n_quest_lie))
            existing_norm_texts.add(ntxt)
            return c.lastrowid

        # A. Nouvelles questions attachées (Jeu 2) rattachées directement aux questions principales (Jeu 1) déjà validées
        # Format : (parent_id, [(texte, cible_override_ou_None, classe_override_ou_None), ...])
        attached_to_existing_j1 = [
            (10107, [  # Les balades en pleine nature
                ("Marcher en raquettes dans la neige", None, None),
                ("Faire de l'accrobranche", None, None),
                ("Faire un pique-nique en pleine nature", None, None),
            ]),
            (43100, [  # Faire du sport
                ("Pratiquer le trail", None, None),
                ("Faire de l'escalade", None, None),
                ("Jouer au badminton", None, None),
                ("Jouer au tennis de table", None, None),
                ("Jouer au golf", None, None),
                ("Faire du snowboard", None, None),
                ("Faire du ski de fond", None, None),
                ("Faire du roller", None, None),
                ("Faire du patin à glace", None, None),
                ("Pratiquer un art martial", None, None),
                ("Suivre des cours de fitness", None, None),
                ("Faire de l'équitation", None, None),
                ("Prendre des cours de danse", None, None),
            ]),
            (1000892, [  # Pratiquer un sport collectif
                ("Jouer au handball", None, None),
            ]),
            (31100, [  # Faire la cuisine
                ("Faire de la pâtisserie maison", None, None),
                ("Préparer les repas de la semaine à l'avance", None, None),
                ("Faire des grillades au barbecue", None, None),
            ]),
            (31200, [  # Faire le ménage
                ("Nettoyer la cuisine après chaque repas", None, None),
                ("Nettoyer la salle de bain", None, None),
                ("Faire un grand ménage de saison", None, None),
            ]),
            (10109, [  # Avoir un animal de compagnie
                ("Avoir un oiseau", None, None),
                ("Avoir un rongeur", None, None),
                ("Avoir des poissons d'aquarium", None, None),
                ("Laisser son animal monter sur le canapé", None, None),
            ]),
            (1000917, [  # Se lever
                ("Se coucher tôt en semaine", None, None),
                ("Veiller tard la nuit", None, None),
                ("Faire la sieste l'après-midi", None, None),
            ]),
            (1000921, [  # S'habiller de façon élégante
                ("Suivre les tendances de la mode", None, None),
                ("Privilégier le confort vestimentaire", None, None),
                ("Porter des vêtements sobres", None, None),
                ("Porter des couleurs vives", None, None),
                ("Se parfumer quotidiennement", None, None),
                ("Se maquiller au quotidien", 2, None),
            ]),
            (44100, [  # Se baigner
                ("Aller dans un parc aquatique", None, None),
            ]),
            (1000934, [  # Aller au spa
                ("Aller en centre de thalassothérapie", None, None),
            ]),
            (10106, [  # Lire des livres ou des romans
                ("Lire des magazines", None, None),
                ("Fréquenter les librairies", None, None),
                ("Fréquenter les bibliothèques", None, None),
            ]),
            (1000943, [  # Méditation et détente
                ("Pratiquer des exercices de respiration", None, None),
            ]),
            (61130, [  # Vacances en Asie
                ("Vacances au Japon", None, None),
                ("Vacances en Thaïlande", None, None),
                ("Vacances à Bali", None, None),
                ("Vacances en Inde", None, None),
                ("Vacances au Vietnam", None, None),
            ]),
            (61140, [  # Vacances en Afrique
                ("Vacances au Maroc", None, None),
                ("Vacances en Tunisie", None, None),
                ("Vacances en Égypte", None, None),
                ("Faire un safari en Afrique", None, None),
                ("Vacances à La Réunion", None, None),
                ("Vacances à l'Île Maurice", None, None),
            ]),
            (61150, [  # Vacances en Amérique
                ("Vacances aux États-Unis", None, None),
                ("Vacances au Canada", None, None),
                ("Vacances au Mexique", None, None),
                ("Vacances aux Caraïbes", None, None),
                ("Vacances en Amérique du Sud", None, None),
            ]),
            (41100, [  # Sortir
                ("Aller dans un parc d'attractions", None, None),
                ("Visiter un zoo", None, None),
                ("Visiter un aquarium", None, None),
                ("Chiner dans les brocantes", None, None),
                ("Faire un escape game", None, None),
                ("Faire du bowling", None, None),
                ("Faire du billard", None, None),
                ("Chanter au karaoké", None, None),
            ]),
            (25100, [  # Dépenser de l'argent
                ("Dépenser en priorité pour les restaurants", None, None),
                ("Dépenser pour les équipements technologiques", None, None),
                ("Dépenser pour les vêtements", None, None),
                ("Offrir des cadeaux généreux", None, None),
            ]),
            (20103, [  # Exprimer facilement ses émotions
                ("Avoir besoin d'être rassuré(e)", None, None),
            ]),
            (20102, [  # Besoin d'indépendance et de solitude
                ("S'accorder des soirées en solo", None, None),
                ("Garder un cercle d'amis personnel", None, None),
                ("Partir en week-end avec ses amis sans son partenaire", None, None),
            ]),
            (20107, [  # Consommer de l'alcool en soirée
                ("Boire de l'alcool uniquement aux grandes occasions", None, None),
                ("S'abstenir totalement d'alcool", None, None),
            ]),
            (24100, [  # Porter de la lingerie
                ("Porter de la lingerie en dentelle", 2, None),
                ("Porter un ensemble de lingerie coordonné", 2, None),
                ("Porter un soutien-gorge push-up", 2, None),
            ]),
            (30102, [  # Dormir totalement nu
                ("Se promener nu(e) chez soi", None, None),
                ("Dormir en sous-vêtements", None, None),
            ]),
            (40108, [  # Faire l'amour dans des endroits insolites
                ("Faire l'amour dans une chambre d'hôtel", None, None),
                ("Faire l'amour dans un jacuzzi", None, None),
                ("Faire l'amour dans une piscine privée", None, None),
                ("Faire l'amour sur une plage isolée", None, None),
            ]),
            (90105, [  # Jeux de rôle avec personnages
                ("Jouer un scénario en uniforme", None, None),
                ("Jouer aux inconnus dans un bar", None, None),
            ]),
            (90108, [  # Filmer ses ébats
                ("Prendre des photos intimes en couple", None, None),
                ("Visionner ensemble les vidéos du couple", None, None),
            ]),
            (90109, [  # Fantasme de la fessée érotique (spanking)
                ("Donner une fessée érotique (pratiquer)", None, None),
                ("Recevoir une fessée érotique", None, None),
            ]),
            (90104, [  # Pratiques BDSM avec entraves
                ("Attacher son partenaire (pratiquer)", None, None),
                ("Se faire attacher (recevoir)", None, None),
            ]),
        ]

        for pid_ex, items_ex in attached_to_existing_j1:
            c.execute("SELECT id, classe, thematique, sujet, n_thema, n_sujet, cible, type FROM questions WHERE id = ?", (pid_ex,))
            p_row = c.fetchone()
            if not p_row:
                continue
            for item_txt, cib_ovr, cls_ovr in items_ex:
                _insert_arbitrage_q(
                    2,
                    cib_ovr if cib_ovr is not None else p_row["cible"],
                    cls_ovr if cls_ovr is not None else p_row["classe"],
                    p_row["thematique"],
                    p_row["sujet"],
                    p_row["type"],
                    item_txt,
                    p_row["n_thema"],
                    p_row["n_sujet"],
                    p_row["id"],
                )

        # B. Nouveaux groupes complets : Question principale (Jeu 1) + Questions attachées (Jeu 2)
        # Format : (classe, thematique, sujet, n_thema, n_sujet, qtype, cible_parent, parent_texte, [(child_texte, child_cible_ou_None), ...])
        new_j1_j2_groups = [
            # --- CLASSE 1 : ACTIVITÉS ---
            (1, "Activités", "Plein air & Nature", 4, 2, "M", 0, "Pratiquer une activité nautique", [
                ("Faire du canoë", None),
                ("Faire du kayak", None),
                ("Faire du stand-up paddle", None),
                ("Faire de la voile", None),
                ("Faire de la plongée sous-marine", None),
                ("Faire du snorkeling", None),
                ("Faire du surf", None),
                ("Faire du bodyboard", None),
                ("Faire du ski nautique", None),
                ("Faire du wakeboard", None),
            ]),
            (1, "Activités", "Plein air & Nature", 4, 2, "M", 0, "Observer la nature", [
                ("Observer les étoiles", None),
                ("Cueillir des champignons", None),
                ("Pêcher", None),
                ("Observer les oiseaux", None),
            ]),
            (1, "Activités", "Pratique sportive", 4, 3, "M", 0, "Assister à un événement sportif", [
                ("Aller au stade voir un match", None),
                ("Assister à un tournoi de tennis", None),
                ("Assister à une course automobile", None),
                ("Suivre les Jeux Olympiques", None),
            ]),
            (1, "Activités", "Tâches domestiques", 3, 1, "M", 0, "Faire les courses", [
                ("Faire les courses en supermarché", None),
                ("Faire les marchés locaux", None),
                ("Planifier les menus de la semaine", None),
            ]),
            (1, "Activités", "Tâches domestiques", 3, 1, "M", 0, "Ranger son intérieur", [
                ("Trier régulièrement ses affaires", None),
                ("Sortir les poubelles", None),
                ("Gérer le tri sélectif", None),
            ]),
            (1, "Activités", "Tâches domestiques", 3, 1, "M", 0, "Entretenir sa voiture", [
                ("Laver sa voiture", None),
                ("Gérer les révisions mécaniques", None),
            ]),

            # --- CLASSE 1 : COMPORTEMENT ---
            (1, "Comportement", "Style de vie & Quotidien", 2, 2, "M", 0, "Utiliser les réseaux sociaux", [
                ("Consulter les réseaux sociaux quotidiennement", None),
                ("Publier sa vie privée sur les réseaux sociaux", None),
                ("Poser son téléphone pendant les moments à deux", None),
                ("Déconnecter des écrans le week-end", None),
            ]),
            (1, "Comportement", "Style de vie & Quotidien", 2, 2, "M", 0, "Se déplacer au quotidien", [
                ("Conduire une voiture au quotidien", None),
                ("Prendre les transports en commun", None),
                ("Utiliser le vélo comme moyen de transport", None),
                ("Circuler en trottinette", None),
                ("Circuler à moto", None),
                ("Circuler en scooter", None),
                ("Marcher à pied en ville", None),
            ]),
            (1, "Comportement", "Style de vie & Quotidien", 2, 2, "M", 0, "Adopter une démarche écologique", [
                ("Composter ses déchets organiques", None),
                ("Acheter des produits d'occasion", None),
                ("Réduire sa consommation d'énergie", None),
                ("Limiter les trajets en avion", None),
            ]),
            (1, "Comportement", "Style de vie & Quotidien", 2, 2, "M", 0, "Gérer son organisation quotidienne", [
                ("Être ponctuel(le) aux rendez-vous", None),
                ("Maintenir un logement ordonné", None),
                ("Accepter un léger désordre chez soi", None),
                ("Planifier ses journées à l'avance", None),
            ]),
            (1, "Comportement", "Vestimentaire", 2, 4, "M", 2, "Porter une robe", [
                ("Porter une robe courte", 2),
                ("Porter une robe longue", 2),
                ("Porter une robe moulante", 2),
            ]),

            # --- CLASSE 1 : DIVERTISSEMENTS & LOISIRS ---
            (1, "Divertissements & Loisirs", "Baignade", 4, 4, "M", 0, "Aller à la plage", [
                ("Bronzer au soleil", None),
                ("Rester sous un parasol", None),
                ("Jouer aux raquettes sur la plage", None),
            ]),
            (1, "Divertissements & Loisirs", "Médias & Lecture", 4, 2, "M", 0, "Utiliser le streaming vidéo", [
                ("Regarder des documentaires en ligne", None),
                ("Enchaîner plusieurs épisodes d'une série", None),
                ("Regarder des vidéos sur YouTube", None),
                ("Écouter des podcasts", None),
            ]),
            (1, "Divertissements & Loisirs", "Relaxation", 4, 5, "M", 0, "Se détendre chez soi", [
                ("Prendre un long bain chaud", None),
                ("Passer un dimanche tranquille à la maison", None),
            ]),
            (1, "Divertissements & Loisirs", "Relaxation", 4, 5, "M", 0, "Pratiquer un loisir créatif", [
                ("Dessiner pour se détendre", None),
                ("Peindre pour se détendre", None),
                ("Jouer d'un instrument de musique", None),
                ("Chanter pour le plaisir", None),
                ("Faire de la couture", None),
                ("Faire du tricot", None),
            ]),
            (1, "Divertissements & Loisirs", "Vacances & Voyages", 4, 6, "M", 0, "Organiser ses vacances", [
                ("Passer des vacances reposantes", None),
                ("Passer des vacances sportives", None),
                ("Multiplier les visites culturelles en voyage", None),
                ("Séjourner en hôtel tout compris", None),
                ("Louer une maison de vacances", None),
                ("Préparer un programme détaillé avant de partir", None),
                ("Voyager hors saison", None),
            ]),
            (1, "Divertissements & Loisirs", "Événements & Sorties", 4, 1, "M", 0, "Jouer à des jeux", [
                ("Jouer aux jeux de cartes", None),
                ("Jouer au poker", None),
                ("Jouer aux échecs", None),
                ("Jouer aux jeux vidéo en couple", None),
            ]),

            # --- CLASSE 1 : GOÛTS (Type G) ---
            (1, "Goûts", "Alimentation & Cuisine", 2, 3, "G", 0, "Fruits à coque", [
                ("Amandes", None),
                ("Noix", None),
                ("Noisettes", None),
                ("Pistaches", None),
                ("Noix de cajou", None),
                ("Cacahuètes", None),
            ]),
            (1, "Goûts", "Alimentation & Cuisine", 2, 3, "G", 0, "Fruits secs", [
                ("Dattes", None),
                ("Figues sèches", None),
                ("Raisins secs", None),
                ("Pruneaux", None),
                ("Abricots secs", None),
            ]),
            (1, "Goûts", "Alimentation & Cuisine", 2, 3, "G", 0, "Restauration rapide", [
                ("Pizza", None),
                ("Burger", None),
                ("Kebab", None),
                ("Tacos", None),
                ("Burritos", None),
                ("Sushis", None),
                ("Makis", None),
                ("Sandwich", None),
                ("Panini", None),
                ("Quiche", None),
                ("Tarte salée", None),
                ("Crêpe salée", None),
                ("Galette bretonne", None),
            ]),
            (1, "Goûts", "Alimentation & Cuisine", 2, 3, "G", 0, "Champignons", [
                ("Champignons de Paris", None),
                ("Cèpes", None),
                ("Girolles", None),
                ("Morilles", None),
                ("Truffe", None),
                ("Pleurotes", None),
                ("Shiitakés", None),
            ]),
            (1, "Goûts", "Culture & Médias", 2, 4, "G", 0, "Arts créatifs", [
                ("Aquarelle", None),
                ("Peinture à l'huile", None),
                ("Dessin", None),
                ("Céramique", None),
                ("Poterie", None),
                ("Calligraphie", None),
                ("Gravure", None),
                ("Broderie", None),
            ]),

            # --- CLASSE 2 : COMPORTEMENT ---
            (2, "Comportement", "Argent & Finances", 2, 5, "M", 0, "Placer son épargne", [
                ("Investir en bourse", None),
                ("Souscrire une assurance-vie", None),
                ("Épargner pour la retraite", None),
            ]),
            (2, "Comportement", "Argent & Finances", 2, 5, "M", 0, "Gérer l'addition au restaurant", [
                ("Inviter régulièrement ses proches", None),
                ("Alterner les invitations lors des sorties", None),
            ]),
            (2, "Comportement", "Caractère & Émotions", 2, 1, "M", 0, "Avoir le sens de l'humour", [
                ("Avoir un humour pince-sans-rire", None),
                ("Taquiner gentiment son partenaire", None),
                ("Apprécier l'humour noir", None),
            ]),
            (2, "Comportement", "Caractère & Émotions", 2, 1, "M", 0, "Être sociable", [
                ("Aller facilement vers les inconnus", None),
                ("Rester réservé(e) en groupe", None),
                ("Apprécier les grandes réunions conviviales", None),
                ("Préférer les échanges en petit comité", None),
            ]),
            (2, "Comportement", "Caractère & Émotions", 2, 1, "M", 0, "Être spontané(e)", [
                ("Décider d'une sortie à la dernière minute", None),
                ("Avoir besoin d'anticipation", None),
                ("S'adapter facilement aux imprévus", None),
            ]),
            (2, "Comportement", "Caractère & Émotions", 2, 1, "M", 0, "Gérer son stress", [
                ("Garder son calme sous pression", None),
                ("Exprimer ses contrariétés à chaud", None),
                ("Rester optimiste face aux difficultés", None),
            ]),
            (2, "Comportement", "Caractère & Émotions", 2, 1, "M", 0, "Être romantique", [
                ("Échanger des gestes tendres chaque jour", None),
                ("Faire des surprises sans occasion", None),
                ("Laisser des petits mots doux", None),
                ("Célébrer la Saint-Valentin", None),
                ("Célébrer les anniversaires de couple", None),
            ]),
            (2, "Comportement", "Style de vie & Quotidien", 2, 2, "M", 0, "Prendre soin de sa santé", [
                ("Avoir une hygiène de vie équilibrée", None),
                ("Surveiller son alimentation", None),
                ("Privilégier les médecines douces", None),
            ]),
            (2, "Comportement", "Style de vie & Quotidien", 2, 2, "M", 0, "S'investir dans sa carrière", [
                ("Faire passer ses projets professionnels en priorité", None),
                ("Travailler régulièrement en télétravail", None),
                ("Travailler tard le soir", None),
                ("Préserver son temps libre hors travail", None),
            ]),
            (2, "Comportement", "Style de vie & Quotidien", 2, 2, "M", 0, "Choisir son lieu de vie", [
                ("Vivre en grande ville", None),
                ("Vivre à la campagne", None),
                ("Vivre au bord de la mer", None),
                ("Vivre à la montagne", None),
            ]),
            (2, "Comportement", "Vestimentaire", 2, 4, "M", 0, "S'habiller à la maison", [
                ("Rester en pyjama chez soi", None),
                ("Soigner sa tenue à la maison", None),
                ("Marcher pieds nus chez soi", None),
            ]),
            (2, "Comportement", "Vie de couple & Relations", 2, 6, "M", 0, "Relations avec la famille", [
                ("Voir sa famille très régulièrement", None),
                ("Entretenir des liens proches avec la belle-famille", None),
                ("Passer les fêtes en famille élargie", None),
                ("Préserver le couple des avis familiaux", None),
            ]),
            (2, "Comportement", "Vie de couple & Relations", 2, 6, "M", 0, "Fidélité dans le couple", [
                ("Construire une relation exclusive", None),
                ("Partager l'accès à son téléphone", None),
                ("Conserver un jardin secret", None),
                ("Rester ami(e) avec un(e) ex-partenaire", None),
            ]),

            # --- CLASSE 3 : INTIMES ---
            (3, "Comportement", "Vestimentaire", 2, 4, "M", 1, "Porter un boxer", [
                ("Porter un boxer ajusté", 1),
                ("Porter un boxer fantaisie", 1),
            ]),
            (3, "Comportement", "Vestimentaire", 2, 4, "M", 2, "Ne pas porter de soutien-gorge", [
                ("Ne pas porter de soutien-gorge à la maison", 2),
                ("Ne pas porter de soutien-gorge en sortie", 2),
            ]),
            (3, "Comportement", "Vie de couple & Relations", 2, 6, "M", 0, "Communiquer sur ses désirs intimes", [
                ("Parler librement de son plaisir", None),
                ("Exprimer ce qui déplaît dans l'intimité", None),
                ("Évoquer ses fantasmes sans tabou", None),
            ]),
            (3, "Comportement", "Vie de couple & Relations", 2, 6, "M", 0, "Limites de la séduction extérieure", [
                ("Flirter légèrement par jeu", None),
                ("Accepter un échange virtuel séducteur", None),
            ]),
            (3, "Sexualité", "Partenaires", 9, 2, "M", 0, "Pilosité corporelle du partenaire", [
                ("Un(e) partenaire peu poilu(e)", None),
                ("Un(e) partenaire avec une pilosité marquée", None),
                ("Un(e) partenaire épilé(e) intégralement", None),
            ]),
            (3, "Sexualité", "Partenaires", 9, 2, "M", 0, "Situation familiale du partenaire", [
                ("Un(e) partenaire ayant déjà des enfants", None),
                ("Un(e) partenaire divorcé(e)", None),
                ("Un(e) partenaire ayant une grande expérience sentimentale", None),
            ]),
            (3, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Tendresse sensuelle au quotidien", [
                ("Embrasser longuement le cou", None),
                ("Se blottir peau contre peau", None),
                ("Murmurer des mots séducteurs à l'oreille", None),
            ]),

            # --- CLASSE 4 : PRIVÉES (Hors rapport sexuel direct) ---
            (4, "Sexualité", "Partenaires", 9, 2, "M", 0, "Pilosité intime du partenaire", [
                ("Zone intime épilée intégralement", None),
                ("Zone intime taillée", None),
                ("Zone intime au naturel", None),
            ]),
            (4, "Sexualité", "Partenaires", 9, 2, "M", 0, "Tempérament du partenaire dans l'intimité", [
                ("Un(e) partenaire qui prend l'initiative", None),
                ("Un(e) partenaire doux(ce)", None),
                ("Un(e) partenaire fougueux(se)", None),
            ]),
            (4, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Strip-tease devant son partenaire", [
                ("Faire un strip-tease à son partenaire (pratiquer)", None),
                ("Regarder son partenaire faire un strip-tease (recevoir)", None),
            ]),
            (4, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Stimuler les zones érogènes", [
                ("Caresser la poitrine de sa partenaire (pratiquer)", None),
                ("Se faire caresser la poitrine (recevoir)", None),
                ("Mordiller le cou de son partenaire (pratiquer)", None),
                ("Se faire mordiller le cou (recevoir)", None),
                ("Embrasser les oreilles de son partenaire (pratiquer)", None),
                ("Se faire embrasser les oreilles (recevoir)", None),
            ]),
            (4, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Contenus érotiques en couple", [
                ("Regarder un film érotique ensemble", None),
                ("Lire un récit érotique à deux", None),
            ]),

            # --- CLASSE 5 : A CARACTÈRE SEXUEL (Rapports sexuels directs) ---
            (5, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Position du 69", [
                ("Pratiquer le 69", None),
                ("Prolonger les caresses jusqu'à l'orgasme avant pénétration", None),
            ]),
            (5, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Rythmes pendant les rapports", [
                ("Faire l'amour lentement face à face", None),
                ("Avoir des rapports intenses", None),
                ("Pratiquer la levrette", None),
                ("Chevaucher son partenaire (pratiquer)", None),
                ("Se laisser chevaucher par son partenaire (recevoir)", None),
            ]),
            (5, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Spontanéité des rapports sexuels", [
                ("Avoir des rapports rapides en journée", None),
                ("Enchaîner plusieurs rapports dans la même soirée", None),
                ("Avoir des rapports pendant les règles", None),
            ]),
            (5, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Utiliser des lubrifiants intimes", [
                ("Utiliser du lubrifiant pendant les rapports", None),
                ("Utiliser un gel stimulant pendant l'acte", None),
            ]),
            (5, "Sexualité", "Pratiques & Sensualité", 9, 1, "M", 0, "Protection lors des rapports sexuels", [
                ("Utiliser le préservatif en début de relation", None),
                ("Avoir des rapports sans préservatif en couple exclusif", None),
            ]),

            # --- CLASSE 9 : INTERDITS / FANTASMES ---
            (9, "Sexualité", "Fantasmes", 9, 3, "M", 0, "Fétichismes", [
                ("Porter du cuir dans l'intimité", None),
                ("Porter du latex dans l'intimité", None),
                ("Porter du vinyle dans l'intimité", None),
                ("Caresser les pieds de son partenaire (pratiquer)", None),
                ("Se faire caresser les pieds (recevoir)", None),
                ("Embrasser les pieds de son partenaire (pratiquer)", None),
                ("Se faire embrasser les pieds (recevoir)", None),
            ]),
        ]

        for cl, th, suj, nt, ns, qt, cib_p, p_txt, children in new_j1_j2_groups:
            new_pid = _insert_arbitrage_q(1, cib_p, cl, th, suj, qt, p_txt, nt, ns, 0)
            if new_pid:
                for ch_txt, ch_cib in children:
                    _insert_arbitrage_q(
                        2,
                        ch_cib if ch_cib is not None else cib_p,
                        cl,
                        th,
                        suj,
                        qt,
                        ch_txt,
                        nt,
                        ns,
                        new_pid,
                    )

        c.execute("INSERT OR IGNORE INTO app_migrations (name) VALUES ('seed_arbitrage_complete_bank_j1_j2_v2')")
        conn.commit()

    init_user_actions_history_table(conn, c)

    # Table des questions proposées dans Mes Affinités / Simulateur IA (gérées par l'administrateur)
    c.execute("""
        CREATE TABLE IF NOT EXISTS ai_suggested_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            template TEXT NOT NULL,
            requires_comparison INTEGER DEFAULT 0,
            is_active INTEGER DEFAULT 1,
            sort_order INTEGER DEFAULT 100,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    c.execute("SELECT COUNT(*) as cnt FROM ai_suggested_questions")
    if c.fetchone()["cnt"] == 0:
        default_ai_suggs = [
            ("Quels sont nos points forts et zones de vigilance avec {membre} ?", 1, 1, 10),
            ("Résume le profil et la personnalité de {membre}.", 0, 1, 20),
            ("Qu'est-ce que {membre} adore ou n'aime pas dans ses goûts ?", 0, 1, 30),
            ("Quels sont ses traits personnels (+ sur moi) et son mode de vie ?", 0, 1, 40),
        ]
        c.executemany("""
            INSERT INTO ai_suggested_questions (template, requires_comparison, is_active, sort_order)
            VALUES (?, ?, ?, ?)
        """, default_ai_suggs)

    conn.commit()
    try:
        c.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_pseudo_unique_nocase ON profiles(LOWER(TRIM(pseudo)))")
        conn.commit()
    except sqlite3.IntegrityError:
        pass
    conn.close()
        
MULTI_SCALE_PROFILES = {
    "pratique": {
        "label": "Pratique / Activité / Plaisir",
        "V": {1: "Peu", 2: "Régulièrement", 3: "Souvent", 4: "Très souvent", 5: "Accro", 6: "Forte intensité", 7: "Intensif", 8: "Quasi-permanent", 9: "Jamais", 0: "Non renseigné"},
        "A": {1: "Peu", 2: "Régulièrement", 3: "Souvent", 4: "Très souvent", 5: "Accro", 6: "Forte intensité", 7: "Intensif", 8: "Quasi-permanent", 9: "Jamais", 0: "Non renseigné"},
        "D": {1: "Me gêne", 2: "Pour faire plaisir", 3: "Ne me gêne pas", 4: "J'en ai envie", 5: "Indispensable", 6: "Très souhaité", 7: "Prioritaire", 8: "Essentiel", 9: "Impossible", 0: "Non renseigné"},
        "P": {1: "Me gêne", 2: "J'accepte si besoin", 3: "Peu m'importe", 4: "J'aimerais qu'il/elle aime", 5: "Obligatoire", 6: "Très souhaité", 7: "Prioritaire", 8: "Essentiel", 9: "Rédhibitoire", 0: "Non renseigné"},
    },
    "comportement": {
        "label": "Comportement / Caractère / Quotidien",
        "V": {1: "Rarement", 2: "Parfois", 3: "Régulièrement", 4: "Souvent", 5: "Toujours", 9: "Jamais", 0: "Non renseigné"},
        "A": {1: "Rarement", 2: "Parfois", 3: "Régulièrement", 4: "Souvent", 5: "Toujours", 9: "Jamais", 0: "Non renseigné"},
        "D": {1: "Je veux l'éviter", 2: "Je peux faire un effort", 3: "Peu importe", 4: "J'en ai envie", 5: "Indispensable pour moi", 9: "Hors de question", 0: "Non renseigné"},
        "P": {1: "Me dérange", 2: "Je peux m'y adapter", 3: "Ça ne me dérange pas", 4: "C'est un atout", 5: "Indispensable", 9: "Inacceptable", 0: "Non renseigné"},
    },
    "valeurs": {
        "label": "Valeurs & Couple",
        "V": {1: "Très peu", 2: "Modéré", 3: "Important", 4: "Très important", 5: "Fondamental", 9: "Aucune", 0: "Non renseigné"},
        "A": {1: "Très peu", 2: "Modéré", 3: "Important", 4: "Très important", 5: "Fondamental", 9: "Aucune", 0: "Non renseigné"},
        "D": {1: "Je m'en éloigne", 2: "Secondaire", 3: "Neutre", 4: "Important pour moi", 5: "Essentiel", 9: "Rejet total", 0: "Non renseigné"},
        "P": {1: "Me gêne", 2: "J'accepte la différence", 3: "Peu importe", 4: "Souhaitable", 5: "Indispensable", 9: "Incompatible", 0: "Non renseigné"},
    },
    "partenaire": {
        "label": "Attirance / Critères partenaire",
        "V": {1: "Rarement", 2: "Parfois", 3: "Régulièrement", 4: "Souvent", 5: "Exclusivement", 9: "Jamais", 0: "Non renseigné"},
        "A": {1: "Rarement", 2: "Parfois", 3: "Régulièrement", 4: "Souvent", 5: "Exclusivement", 9: "Jamais", 0: "Non renseigné"},
        "D": {1: "Pas attiré(e)", 2: "Pourquoi pas", 3: "Sans importance", 4: "Attiré(e)", 5: "Critère requis", 9: "Exclu", 0: "Non renseigné"},
        "P": {1: "Pas attiré(e)", 2: "Pourquoi pas", 3: "Sans importance", 4: "Attiré(e)", 5: "Critère requis", 9: "Exclu", 0: "Non renseigné"},
    },
}

SUBJECT_SCALE_PROFILE_MAP = {
    "Partenaires": "partenaire",
    "Vie de couple & Relations": "valeurs",
    "Caractère & Émotions": "comportement",
    "Argent & Finances": "comportement",
    "Tâches domestiques": "comportement",
    "Style de vie & Quotidien": "comportement",
    "Vestimentaire": "comportement",
}

def parse_question_config(cfg_raw):
    """Parse config_reponses JSON en dictionnaire sûr."""
    if not cfg_raw:
        return {}
    if isinstance(cfg_raw, dict):
        return cfg_raw
    if isinstance(cfg_raw, str):
        try:
            parsed = json.loads(cfg_raw)
            return parsed if isinstance(parsed, dict) else {}
        except Exception:
            return {}
    return {}

def resolve_question_scale_profile(q_meta=None):
    """Détermine le profil d'échelle applicable à une question multi-axes."""
    if isinstance(q_meta, str):
        return SUBJECT_SCALE_PROFILE_MAP.get(q_meta.strip(), "pratique")
    if not isinstance(q_meta, dict):
        return "pratique"
    cfg = parse_question_config(q_meta.get("config_reponses"))
    explicit = str(cfg.get("scale_profile") or "auto").strip().lower()
    if explicit and explicit != "auto" and explicit in MULTI_SCALE_PROFILES:
        return explicit
    sujet = str(q_meta.get("sujet") or "").strip()
    if sujet in SUBJECT_SCALE_PROFILE_MAP:
        return SUBJECT_SCALE_PROFILE_MAP[sujet]
    return "pratique"

def resolve_question_enabled_axes(q_meta=None, profile_orientation=None, profile_sexe=None):
    """Retourne les axes actifs pour une question (tout ou sous-ensemble de V, A, D, P).
    Pour les questions ciblées Homme (1) ou Femme (2) :
    - Profil Hétérosexuel(le) (ou non précisé) : axe P (Partage / Chez l'autre) masqué -> (V, A, D).
    - Profil Homosexuel(le) ou Bisexuel(le) : axe P activé -> (V, A, D, P) car le/la partenaire peut appartenir à ce sexe.
    """
    if not isinstance(q_meta, dict):
        return ["V", "A", "D", "P"]
    q_type = str(q_meta.get("type") or "M").upper()
    if q_type == "G":
        return ["G"]
    if q_type in ("P", "T"):
        return []
    try:
        cible_val = int(q_meta.get("cible") if q_meta.get("cible") is not None else 0)
    except (ValueError, TypeError):
        cible_val = 0
    orient_low = (profile_orientation or "").strip().lower()
    include_p_for_gendered = False
    if cible_val in (1, 2) and orient_low:
        if orient_low.startswith("bi"):
            include_p_for_gendered = True
        elif orient_low.startswith("homo"):
            try:
                p_sexe = int(profile_sexe or 0)
            except (ValueError, TypeError):
                p_sexe = 0
            # Homo : partenaire du même sexe que le profil
            include_p_for_gendered = (p_sexe == 0 or p_sexe == cible_val)
    cfg = parse_question_config(q_meta.get("config_reponses"))
    # Sur les questions "Attirance / Critères partenaire", l'axe P est redondant avec D
    sujet_low = str(q_meta.get("sujet") or "").strip().lower()
    is_partner_criteria = (str(cfg.get("scale_profile") or "").strip().lower() == "partenaire") or (sujet_low == "partenaires")
    base_allowed = ("V", "A", "D", "P") if (cible_val not in (1, 2) or include_p_for_gendered) else ("V", "A", "D")
    allowed_order = tuple(ax for ax in base_allowed if ax != "P") if is_partner_criteria else base_allowed
    raw_axes = cfg.get("enabled_axes")
    if isinstance(raw_axes, list) and len(raw_axes) > 0:
        wanted = {str(x).upper() for x in raw_axes}
        valid = [ax for ax in allowed_order if ax in wanted]
        if valid:
            return valid
    return list(allowed_order)

def get_axis_label_raw(q_meta, axis, val):
    """Retourne le libellé textuel seul d'une réponse pour une question et un axe donnés."""
    try:
        v = int(float(val))
    except (ValueError, TypeError):
        return f"{val}"
    ax = (axis or "").upper()
    if ax == "G":
        g_labels = {1: "J’aime", 2: "Je n’aime pas", 3: "Sans plus", 4: "J’adore", 5: "Je déteste", 6: "Allergique", 7: "Inconnu", 0: "Non renseigné"}
        return g_labels.get(v, f"Choix {v}")
    if ax in ("V", "A", "D", "P"):
        if isinstance(q_meta, dict):
            cfg = parse_question_config(q_meta.get("config_reponses"))
            custom = (cfg.get("custom_labels") or {}).get(ax) if isinstance(cfg.get("custom_labels"), dict) else None
            if isinstance(custom, dict) and str(v) in custom and str(custom[str(v)]).strip():
                return str(custom[str(v)]).strip()
        prof_key = resolve_question_scale_profile(q_meta)
        prof = MULTI_SCALE_PROFILES.get(prof_key, MULTI_SCALE_PROFILES["pratique"])
        ax_map = prof.get(ax) or {}
        if v in ax_map:
            return ax_map[v]
        fallback_map = MULTI_SCALE_PROFILES["pratique"].get(ax) or {}
        return fallback_map.get(v, f"Niveau {v}")
    return f"{v}"

def enrich_question_scale_meta(q_dict):
    """Enrichit un dictionnaire question avec effective_scale_profile et enabled_axes."""
    if isinstance(q_dict, dict):
        q_dict["effective_scale_profile"] = resolve_question_scale_profile(q_dict)
        q_dict["enabled_axes"] = resolve_question_enabled_axes(q_dict)
    return q_dict

def format_axis_answer_label(axis, val, q_meta=None):
    """Traduit les codes numériques d'Affinity en libellés explicites en français."""
    try:
        v = int(float(val))
    except (ValueError, TypeError):
        return f"{val}"

    ax = (axis or "").upper()
    lbl = get_axis_label_raw(q_meta, ax, v)
    if ax in ("V", "A", "D", "P"):
        if v == 0:
            return lbl
        return f"{lbl} ({v})" if v != 9 else f"{lbl} (code 9)"
    elif ax == "G":
        return f"{lbl} ({v})" if v != 0 else "Non renseigné"
    return f"{v}"

def init_user_actions_history_table(conn, c):
    # Table d'historique complet et traçabilité de toutes les réponses et modifications des utilisateurs
    c.execute('''
        CREATE TABLE IF NOT EXISTS user_actions_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            profile_id INTEGER NOT NULL,
            pseudo TEXT NOT NULL,
            action_category TEXT NOT NULL, -- 'reponse', 'modification'
            action_type TEXT NOT NULL,     -- 'QUESTION_ANSWER', 'IDENTITY_SELF', 'IDENTITY_PARTNER', 'IDENTITY_CARD_UPDATE', 'PASSWORD_CHANGE', 'ACCESS_REQUEST', 'MATCH_REQUEST'
            nature TEXT DEFAULT '1ère saisie', -- '1ère saisie' ou 'Modification'
            target_id INTEGER,
            target_label TEXT,
            summary TEXT NOT NULL,
            details_json TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
        )
    ''')
    # Normaliser les anciennes listes de chaînes (ex: '["1"]') en entiers ('[1]')
    c.execute("SELECT profile_id, allowed_packs, allowed_classes FROM profile_question_access")
    for pqa_row in c.fetchall():
        norm_pks = parse_access_list(pqa_row["allowed_packs"])
        norm_cls = parse_access_list(pqa_row["allowed_classes"])
        new_ap_str = "ALL" if norm_pks == "ALL" else json.dumps(norm_pks)
        new_ac_str = "ALL" if norm_cls == "ALL" else json.dumps(norm_cls)
        if new_ap_str != (pqa_row["allowed_packs"] or "ALL") or new_ac_str != (pqa_row["allowed_classes"] or "ALL"):
            c.execute(
                "UPDATE profile_question_access SET allowed_packs = ?, allowed_classes = ? WHERE profile_id = ?",
                (new_ap_str, new_ac_str, pqa_row["profile_id"])
            )
    conn.commit()
    try:
        c.execute("ALTER TABLE user_actions_history ADD COLUMN nature TEXT DEFAULT '1ère saisie'")
    except sqlite3.OperationalError:
        pass

    c.execute("CREATE INDEX IF NOT EXISTS idx_uah_profile_id ON user_actions_history(profile_id)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_uah_pseudo ON user_actions_history(pseudo)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_uah_created_at ON user_actions_history(created_at)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_uah_category ON user_actions_history(action_category)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_uah_nature ON user_actions_history(nature)")
    c.execute("CREATE INDEX IF NOT EXISTS idx_uah_type ON user_actions_history(action_type)")

    conn.commit()

def log_user_action(conn_or_c, profile_id, pseudo=None, action_category="reponse", action_type="QUESTION_ANSWER", summary="", target_id=None, target_label=None, details=None, nature=None, created_at=None):
    """
    Enregistre un événement dans la table user_actions_history pour assurer l'audit et la traçabilité.
    nature : '1ère saisie' ou 'Modification'
    """
    try:
        if hasattr(conn_or_c, "cursor"):
            c = conn_or_c.cursor()
            should_commit = True
        else:
            c = conn_or_c
            should_commit = False

        if not pseudo:
            c.execute("SELECT pseudo FROM profiles WHERE id = ?", (profile_id,))
            p_row = c.fetchone()
            pseudo = p_row["pseudo"] if p_row else f"Profil #{profile_id}"

        # Détermination de la nature par défaut si non spécifiée
        if not nature:
            nature = "Modification" if action_category == "modification" else "1ère saisie"

        if isinstance(details, dict) and "nature" not in details:
            details["nature"] = nature

        details_str = json.dumps(details, ensure_ascii=False) if details and isinstance(details, (dict, list)) else (details if isinstance(details, str) else None)
        target_label_str = str(target_label)[:250] if target_label else None
        summary_str = str(summary)[:500]

        if created_at:
            c.execute("""
                INSERT INTO user_actions_history 
                (profile_id, pseudo, action_category, action_type, nature, target_id, target_label, summary, details_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (profile_id, pseudo, action_category, action_type, nature, target_id, target_label_str, summary_str, details_str, created_at))
        else:
            now_utc_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            c.execute("""
                INSERT INTO user_actions_history 
                (profile_id, pseudo, action_category, action_type, nature, target_id, target_label, summary, details_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (profile_id, pseudo, action_category, action_type, nature, target_id, target_label_str, summary_str, details_str, now_utc_iso))

        if should_commit:
            conn_or_c.commit()
    except Exception as ex:
        print(f"[AUDIT LOG WARNING] Erreur enregistrement historique : {ex}")

def resolve_audit_actor(handler_self, c):
    """Retourne (profile_id, pseudo) de l'utilisateur authentifié, ou de l'administrateur principal en fallback local."""
    try:
        cur_u = handler_self.get_current_user()
        if cur_u and cur_u.get("id"):
            return cur_u.get("id"), cur_u.get("pseudo") or f"Profil #{cur_u.get('id')}"
    except Exception:
        pass
    c.execute("SELECT id, pseudo FROM profiles WHERE role = 'admin' ORDER BY id LIMIT 1")
    adm = c.fetchone()
    if adm:
        return adm["id"], adm["pseudo"]
    return 1, "Administrateur"

def snapshot_questions_bundle(c, qids):
    """Capture un instantané complet des questions et de leurs réponses avant modification ou suppression."""
    uniq_ids = list(dict.fromkeys(int(x) for x in (qids or []) if x is not None))
    if not uniq_ids:
        return {"questions": [], "answers": [], "identity_answers_self": [], "identity_answers_partner": []}
    ph = ",".join("?" for _ in uniq_ids)
    c.execute(f"SELECT * FROM questions WHERE id IN ({ph}) ORDER BY id", tuple(uniq_ids))
    questions_rows = [dict(r) for r in c.fetchall()]
    c.execute(f"SELECT * FROM answers WHERE question_id IN ({ph})", tuple(uniq_ids))
    answers_rows = [dict(r) for r in c.fetchall()]
    c.execute(f"SELECT * FROM identity_answers_self WHERE question_id IN ({ph})", tuple(uniq_ids))
    self_rows = [dict(r) for r in c.fetchall()]
    c.execute(f"SELECT * FROM identity_answers_partner WHERE question_id IN ({ph})", tuple(uniq_ids))
    partner_rows = [dict(r) for r in c.fetchall()]
    return {
        "questions": questions_rows,
        "answers": answers_rows,
        "identity_answers_self": self_rows,
        "identity_answers_partner": partner_rows,
    }

def restore_snapshot_rows(c, table_name, rows):
    """Réinsère les lignes sauvegardées dans la table cible en ignorant les colonnes obsolètes."""
    if not rows:
        return 0
    c.execute(f"PRAGMA table_info({table_name})")
    valid_cols = [r["name"] for r in c.fetchall()]
    if not valid_cols:
        return 0
    inserted = 0
    for row in rows:
        cols = [col for col in valid_cols if col in row]
        if not cols:
            continue
        ph = ",".join("?" for _ in cols)
        sql = f"INSERT OR IGNORE INTO {table_name} ({','.join(cols)}) VALUES ({ph})"
        c.execute(sql, tuple(row[col] for col in cols))
        inserted += c.rowcount
    return inserted

# ==========================================================================
# DIAGNOSTIC PRÉALABLE : COMPATIBILITÉ IDENTITÉ ("+ SUR MOI" vs "+ SUR L'AUTRE")
# ==========================================================================
def evaluate_identity_compatibility(profile1_id, profile2_id, conn=None):
    """
    Compare l'identité et les caractéristiques physiques/style entre Profil 1 ("Moi") et Profil 2 ("L'autre") :
    - Est-ce que Profil 2 satisfait les critères tolérés de Profil 1 ? (+ sur l'autre de P1 vs + sur moi de P2)
    - Est-ce que Profil 1 satisfait les critères tolérés de Profil 2 ? (+ sur l'autre de P2 vs + sur moi de P1)
    Renvoie un diagnostic complet : compatible ou non, score %, badges et détail des critères.
    """
    should_close = False
    if conn is None:
        conn = get_db()
        should_close = True
    c = conn.cursor()

    try:
        c.execute("SELECT id, pseudo, role FROM profiles WHERE id = ?", (profile1_id,))
        p1 = c.fetchone()
        c.execute("SELECT id, pseudo, role FROM profiles WHERE id = ?", (profile2_id,))
        p2 = c.fetchone()
        if not p1 or not p2:
            return {"error": "L'un des profils n'existe pas."}

        # Fiches d'identité
        c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (profile1_id,))
        id1 = c.fetchone()
        c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (profile2_id,))
        id2 = c.fetchone()

        # Réponses '+ sur moi'
        c.execute("SELECT question_id, valeur_num, valeur_text FROM identity_answers_self WHERE profile_id = ?", (profile1_id,))
        self1 = {r["question_id"]: dict(r) for r in c.fetchall()}
        c.execute("SELECT question_id, valeur_num, valeur_text FROM identity_answers_self WHERE profile_id = ?", (profile2_id,))
        self2 = {r["question_id"]: dict(r) for r in c.fetchall()}

        # Tolérances '+ sur l'autre'
        c.execute("SELECT question_id, min_val, max_val, options_json, indifferent FROM identity_answers_partner WHERE profile_id = ?", (profile1_id,))
        part1 = {}
        for r in c.fetchall():
            opts = []
            if r["options_json"]:
                try:
                    opts = json.loads(r["options_json"])
                except Exception:
                    pass
            part1[r["question_id"]] = {
                "min_val": r["min_val"],
                "max_val": r["max_val"],
                "options": opts,
                "indifferent": bool(r["indifferent"])
            }

        c.execute("SELECT question_id, min_val, max_val, options_json, indifferent FROM identity_answers_partner WHERE profile_id = ?", (profile2_id,))
        part2 = {}
        for r in c.fetchall():
            opts = []
            if r["options_json"]:
                try:
                    opts = json.loads(r["options_json"])
                except Exception:
                    pass
            part2[r["question_id"]] = {
                "min_val": r["min_val"],
                "max_val": r["max_val"],
                "options": opts,
                "indifferent": bool(r["indifferent"])
            }

        # Paires de questions classe 8
        c.execute("""
            SELECT qp.id as p_id, qp.cible as p_cible, qp.texte as p_texte, qp.sujet as p_sujet, qp.config_reponses as p_cfg,
                   qt.id as t_id, qt.cible as t_cible, qt.texte as t_texte, qt.sujet as t_sujet, qt.config_reponses as t_cfg
            FROM questions qp
            JOIN questions qt ON qp.n_quest_lie = qt.id
            WHERE qp.classe = 8 AND qp.type = 'P'
            ORDER BY qp.id
        """)
        pairs = c.fetchall()

        # Fallbacks avec les colonnes de identity_cards
        def get_card_fallback(card, label):
            if not card:
                return None, None
            lbl = label.lower()
            if "taille" in lbl or "stature" in lbl:
                return card["taille"], None
            elif "poids" in lbl or "corpulence" in lbl:
                return card["poids"], None
            elif "pointure" in lbl:
                return card["pointure"], None
            elif "poitrine" in lbl and "tour" in lbl:
                return card["tour_poitrine"], None
            elif "taille" in lbl and "tour" in lbl:
                return card["tour_taille"], None
            elif "hanche" in lbl:
                return card["tour_hanches"], None
            elif "cheveux" in lbl and "couleur" in lbl:
                return None, card["couleur_cheveux"]
            elif "origine" in lbl:
                return None, card["origines"]
            elif "style" in lbl:
                return None, card["style"]
            return None, None

        def evaluate_one_direction(evaluator_pseudo, target_pseudo, part_dict, self_target_dict, target_card):
            details = []
            for pair in pairs:
                p_id = pair["p_id"]
                t_id = pair["t_id"]
                dim_name = pair["p_texte"]

                cfg = {}
                if pair["p_cfg"]:
                    try:
                        cfg = json.loads(pair["p_cfg"])
                    except Exception:
                        pass
                kind = cfg.get("mode", "select")
                unit = cfg.get("unit", "")
                dim_short = cfg.get("dimension") or cfg.get("label") or dim_name

                # Critère recherché par l'évaluateur (sur t_id ou p_id)
                criterion = part_dict.get(t_id) or part_dict.get(p_id)
                if not criterion:
                    continue

                # Réponse effective de la cible (sur p_id)
                target_ans = self_target_dict.get(p_id)
                v_num = target_ans.get("valeur_num") if target_ans else None
                v_txt = target_ans.get("valeur_text") if target_ans else None

                # Fallback carte d'identité si non renseigné
                if v_num is None and (v_txt is None or not str(v_txt).strip()):
                    fb_num, fb_txt = get_card_fallback(target_card, dim_name)
                    if fb_num is not None:
                        v_num = fb_num
                    if fb_txt is not None:
                        v_txt = fb_txt

                # 1. Ouvert(e) à tout (Indifférent)
                if criterion.get("indifferent"):
                    val_display = f"{v_num} {unit}" if v_num is not None else (v_txt or "Non précisé")
                    details.append({
                        "dimension": dim_short,
                        "kind": kind,
                        "unit": unit,
                        "status": "compatible",
                        "badge": "✅ Ouvert(e) à tout",
                        "is_indifferent": True,
                        "valeur_cible": val_display,
                        "detail": "Aucune exigence particulière (Ouvert(e) à tout)"
                    })
                    continue

                # 2. Critère numérique (plage Min / Max)
                if kind == "numeric":
                    min_v = criterion.get("min_val")
                    max_v = criterion.get("max_val")
                    if min_v is None and max_v is None:
                        continue

                    if v_num is None:
                        details.append({
                            "dimension": dim_short,
                            "kind": kind,
                            "unit": unit,
                            "status": "inconnu",
                            "badge": "⚪ Non renseigné",
                            "is_indifferent": False,
                            "valeur_cible": "Non précisé",
                            "detail": f"Attendu : [{min_v or 0} à {max_v or '∞'} {unit}] (Non renseigné par {target_pseudo})"
                        })
                    else:
                        low = min_v if min_v is not None else -999999
                        high = max_v if max_v is not None else 999999
                        if low <= v_num <= high:
                            details.append({
                                "dimension": dim_short,
                                "kind": kind,
                                "unit": unit,
                                "status": "compatible",
                                "badge": "✅ Compatible",
                                "is_indifferent": False,
                                "valeur_cible": f"{v_num} {unit}",
                                "detail": f"{v_num} {unit} (Plage tolérée : {min_v or 0} à {max_v or '∞'} {unit})"
                            })
                        else:
                            details.append({
                                "dimension": dim_short,
                                "kind": kind,
                                "unit": unit,
                                "status": "incompatible",
                                "badge": "❌ Hors tolérances",
                                "is_indifferent": False,
                                "valeur_cible": f"{v_num} {unit}",
                                "detail": f"{v_num} {unit} hors de la plage tolérée [{min_v or 0} à {max_v or '∞'} {unit}]"
                            })
                else: # 3. Critère liste d'options
                    options = criterion.get("options") or []
                    if not options:
                        continue

                    if not v_txt or not str(v_txt).strip():
                        details.append({
                            "dimension": dim_short,
                            "kind": kind,
                            "unit": "",
                            "status": "inconnu",
                            "badge": "⚪ Non renseigné",
                            "is_indifferent": False,
                            "valeur_cible": "Non précisé",
                            "detail": f"Options acceptées : {', '.join(options)} (Non précisé par {target_pseudo})"
                        })
                    else:
                        val_str = str(v_txt).strip().lower()
                        opts_lower = [str(o).strip().lower() for o in options]
                        match = any(o in val_str or val_str in o for o in opts_lower)
                        if match:
                            details.append({
                                "dimension": dim_short,
                                "kind": kind,
                                "unit": "",
                                "status": "compatible",
                                "badge": "✅ Compatible",
                                "is_indifferent": False,
                                "valeur_cible": v_txt,
                                "detail": f"« {v_txt} » correspond aux préférences acceptées"
                            })
                        else:
                            details.append({
                                "dimension": dim_short,
                                "kind": kind,
                                "unit": "",
                                "status": "incompatible",
                                "badge": "❌ Non souhaité",
                                "is_indifferent": False,
                                "valeur_cible": v_txt,
                                "detail": f"« {v_txt} » ne fait pas partie des options acceptées ({', '.join(options)})"
                            })
            return details

        p1_pseudo = p1["pseudo"] or "Profil 1"
        p2_pseudo = p2["pseudo"] or "Profil 2"

        dir1_details = evaluate_one_direction(p1_pseudo, p2_pseudo, part1, self2, id2)
        dir2_details = evaluate_one_direction(p2_pseudo, p1_pseudo, part2, self1, id1)

        all_tests = dir1_details + dir2_details
        compatibles = [t for t in all_tests if t["status"] == "compatible"]
        incompatibles = [t for t in all_tests if t["status"] == "incompatible"]
        inconnus = [t for t in all_tests if t["status"] == "inconnu"]

        total_checked = len(compatibles) + len(incompatibles)
        is_compatible = (len(incompatibles) == 0)

        if total_checked == 0:
            compat_level = "NON_EVALUE"
            compat_score = 100
            summary_badge = "ℹ️ Tolérances non définies"
            summary_text = "Aucune exigence particulière n'a été définie pour le moment par les profils. Pas d'incompatibilité identifiée."
        elif is_compatible:
            compat_level = "COMPATIBLE"
            compat_score = 100
            summary_badge = f"✅ Profils Compatibles ({len(compatibles)}/{total_checked})"
            summary_text = f"Tous les critères mutuels définis ({len(compatibles)} validé(s)) sont respectés !"
        else:
            compat_score = round((len(compatibles) / total_checked) * 100) if total_checked > 0 else 0
            compat_level = "PARTIEL" if compat_score >= 60 else "INCOMPATIBLE"
            summary_badge = f"⚠️ {len(incompatibles)} divergence(s) ({compat_score}%)"
            summary_text = f"{len(incompatibles)} critère(s) sur {total_checked} vérifié(s) se situent hors des tolérances réciproques."

        return {
            "is_compatible": is_compatible,
            "compatibility_level": compat_level,
            "compatibility_score": compat_score,
            "summary_badge": summary_badge,
            "summary_text": summary_text,
            "total_criteria_defined": len(all_tests),
            "total_checked": total_checked,
            "compatible_count": len(compatibles),
            "incompatible_count": len(incompatibles),
            "unknown_count": len(inconnus),
            "p1_towards_p2": {
                "evaluator": p1_pseudo,
                "target": p2_pseudo,
                "criteria": dir1_details
            },
            "p2_towards_p1": {
                "evaluator": p2_pseudo,
                "target": p1_pseudo,
                "criteria": dir2_details
            }
        }
    finally:
        if should_close:
            conn.close()

def _parse_class_bool_map(raw_val) -> dict:
    """Normalise un dictionnaire JSON/dict/liste de permissions booléennes par catégorie (ex: {'1': True, '2': False})."""
    if raw_val is None or raw_val == "":
        return {}
    if isinstance(raw_val, dict):
        return {str(k): bool(v) for k, v in raw_val.items()}
    if isinstance(raw_val, (list, tuple, set)):
        res = {}
        for x in raw_val:
            try:
                res[str(int(x))] = True
            except Exception:
                pass
        return res
    if isinstance(raw_val, str):
        s = raw_val.strip()
        if not s or s == "{}":
            return {}
        if s.upper() == "ALL":
            return {str(cl): True for cl in (1, 2, 3, 4, 5, 9)}
        try:
            parsed = json.loads(s)
            return _parse_class_bool_map(parsed)
        except Exception:
            return {}
    return {}


def _parse_restitution_field(raw_val):
    """Normalise proposed_restitution / validated_restitution (dict JSON ou chaîne 'percentage'/'detail')."""
    if isinstance(raw_val, dict):
        return raw_val
    if isinstance(raw_val, str):
        s = raw_val.strip()
        if s.startswith("{"):
            try:
                parsed = json.loads(s)
                if isinstance(parsed, dict):
                    return parsed
            except Exception:
                pass
        return s or "percentage"
    return "percentage"


def _mask_affinity_private_answers(aff_result, viewer_id, sender_id, receiver_id, validated_private_map=None, c=None):
    """Masque les réponses privées non autorisées dans questions_details selon le profil consultant l'affinité."""
    if not isinstance(aff_result, dict):
        return aff_result
    qdetails = aff_result.get("questions_details")
    if not isinstance(qdetails, list):
        return aff_result

    priv_map = _parse_class_bool_map(validated_private_map)
    s_id = int(sender_id)
    r_id = int(receiver_id)
    v_id = int(viewer_id) if viewer_id is not None else None

    live_p1_priv = set()
    live_p2_priv = set()
    if c is not None:
        try:
            c.execute("""
                SELECT DISTINCT profile_id, question_id
                FROM answers
                WHERE profile_id IN (?, ?) AND COALESCE(is_private, 0) = 1
            """, (s_id, r_id))
            for row in c.fetchall():
                if int(row["profile_id"]) == s_id:
                    live_p1_priv.add(int(row["question_id"]))
                else:
                    live_p2_priv.add(int(row["question_id"]))
        except Exception:
            pass

    new_details = []
    for q in qdetails:
        if not isinstance(q, dict):
            new_details.append(q)
            continue
        item = dict(q)
        qid = int(item.get("id") or 0)
        cl_str = str(item.get("classe") or 1)

        p1_is_priv = bool(item.get("p1_is_private")) or (qid in live_p1_priv)
        p2_is_priv = bool(item.get("p2_is_private")) or (qid in live_p2_priv)
        item["p1_is_private"] = p1_is_priv
        item["p2_is_private"] = p2_is_priv

        if v_id == s_id:
            item["p1_private_masked"] = False
            if p2_is_priv and not priv_map.get(cl_str, False):
                item["p2_answers"] = {}
                item["p2_private_masked"] = True
            else:
                item["p2_private_masked"] = False
        elif v_id == r_id:
            item["p2_private_masked"] = False
            if p1_is_priv:
                item["p1_answers"] = {}
                item["p1_private_masked"] = True
            else:
                item["p1_private_masked"] = False
        else:
            item["p1_private_masked"] = bool(item.get("p1_private_masked"))
            item["p2_private_masked"] = bool(item.get("p2_private_masked"))

        new_details.append(item)

    res_copy = dict(aff_result)
    res_copy["questions_details"] = new_details

    # Masquage des motifs privés sur la liste d'incompatibilités si présente
    incomp_list = aff_result.get("incompatibilites")
    if isinstance(incomp_list, list):
        masked_incomp = []
        for inc in incomp_list:
            if not isinstance(inc, dict):
                masked_incomp.append(inc)
                continue
            item = dict(inc)
            qid = int(item.get("id") or 0)
            cl_str = str(item.get("classe") or 1)
            p1_priv = bool(item.get("p1_is_private")) or (qid in live_p1_priv)
            p2_priv = bool(item.get("p2_is_private")) or (qid in live_p2_priv)
            blocked = (v_id == s_id and p2_priv and not priv_map.get(cl_str, False)) or (v_id == r_id and p1_priv)
            if blocked:
                item["reason"] = "Réponse privée — incompatibilité détectée"
                item["private_masked"] = True
            else:
                item["private_masked"] = False
            masked_incomp.append(item)
        res_copy["incompatibilites"] = masked_incomp

    return res_copy


# ==========================================
# ALGORITHME DE CALCUL D'AFFINITÉ (MOTEUR)
# ==========================================
def is_question_eligible_for_profile(cible, config_reponses_raw, prof_sexe, prof_orientation=""):
    """Détermine si une question est applicable à un profil selon relation_rule (si défini) ou cible."""
    cfg = parse_question_config(config_reponses_raw)
    rule = (cfg.get("relation_rule") or "").strip() if isinstance(cfg, dict) else ""
    try:
        s = int(prof_sexe or 0)
    except (ValueError, TypeError):
        s = 0
    orient_low = (prof_orientation or "").strip().lower()
    is_homo = orient_low.startswith("homo")
    is_bi = orient_low.startswith("bi")
    is_hetero = orient_low.startswith("hétéro") or orient_low.startswith("hetero") or (not is_homo and not is_bi)

    if rule:
        if s not in (1, 2):
            return True
        if rule == "receive_male":
            return s == 1
        if rule == "receive_female":
            return s == 2
        if rule == "give_to_male":
            return (s == 2 and (is_hetero or is_bi)) or (s == 1 and (is_homo or is_bi))
        if rule == "give_to_female":
            return (s == 1 and (is_hetero or is_bi)) or (s == 2 and (is_homo or is_bi))
        if rule == "involves_male":
            return not (s == 2 and is_homo)
        if rule == "involves_female":
            return not (s == 1 and is_homo)

    try:
        c_val = int(cible or 0)
    except (ValueError, TypeError):
        c_val = 0
    if s in (1, 2) and c_val in (1, 2) and c_val != s:
        return False
    return True


def compute_category_completion_eligibility(c, profile1_id, profile2_id, min_pct=50.0):
    """Calcule le taux de réponse par couple (Jeu, Catégorie) ET agrégé par catégorie (1,2,3,4,5,9).
    Un couple jeu/catégorie n'est éligible au calcul d'affinité que si LES DEUX profils ont répondu à >= min_pct% des questions.
    """
    categories = [1, 2, 3, 4, 5, 9]
    p1_id = int(profile1_id)
    p2_id = int(profile2_id)

    def _get_profile_meta(pid):
        row = c.execute("SELECT sexe, COALESCE(orientation_sexuelle, '') as orientation_sexuelle FROM identity_cards WHERE profile_id = ?", (pid,)).fetchone()
        s_val = int(row["sexe"] or 0) if row and row["sexe"] in (1, 2) else 0
        o_val = (row["orientation_sexuelle"] if row else "") or ""
        return s_val, o_val

    def _get_answered_set(pid):
        return {r[0] for r in c.execute("SELECT DISTINCT question_id FROM answers WHERE profile_id = ? AND question_id > 0", (pid,)).fetchall()}

    (s1, o1), (s2, o2) = _get_profile_meta(p1_id), _get_profile_meta(p2_id)
    a1, a2 = _get_answered_set(p1_id), _get_answered_set(p2_id)

    # Couples (pack_id, classe) existants en base
    pair_rows = c.execute("""
        SELECT DISTINCT q.pack_id, COALESCE(p.nom, 'Jeu ' || q.pack_id) as pack_nom, q.classe
        FROM questions q
        LEFT JOIN question_packs p ON p.id = q.pack_id
        WHERE q.id > 0 AND q.classe IN (1, 2, 3, 4, 5, 9) AND COALESCE(q.status, 'validated') = 'validated'
        ORDER BY q.pack_id ASC, q.classe ASC
    """).fetchall()

    pairs_result = {}
    pairs_list = []
    eligible_pairs = []

    for pr in pair_rows:
        pk_id = int(pr["pack_id"] or 1)
        pk_nom = pr["pack_nom"] or f"Jeu {pk_id}"
        cl = int(pr["classe"])
        key = f"{pk_id}:{cl}"

        all_pair_qs = c.execute(
            "SELECT id, cible, config_reponses FROM questions WHERE id > 0 AND pack_id = ? AND classe = ? AND COALESCE(status, 'validated') = 'validated'",
            (pk_id, cl)
        ).fetchall()
        q1_ids = [r[0] for r in all_pair_qs if is_question_eligible_for_profile(r[1], r[2], s1, o1)]
        q2_ids = [r[0] for r in all_pair_qs if is_question_eligible_for_profile(r[1], r[2], s2, o2)]

        t1, t2 = len(q1_ids), len(q2_ids)
        c1 = sum(1 for qid in q1_ids if qid in a1)
        c2 = sum(1 for qid in q2_ids if qid in a2)
        pct1 = round((c1 / t1) * 100.0, 1) if t1 > 0 else 0.0
        pct2 = round((c2 / t2) * 100.0, 1) if t2 > 0 else 0.0
        is_elig = (t1 > 0 and t2 > 0 and pct1 >= min_pct and pct2 >= min_pct)
        if is_elig:
            eligible_pairs.append(key)

        item = {
            "key": key,
            "pack_id": pk_id,
            "pack_nom": pk_nom,
            "classe": cl,
            "p1_answered": c1,
            "p1_total": t1,
            "p1_pct": pct1,
            "p2_answered": c2,
            "p2_total": t2,
            "p2_pct": pct2,
            "eligible": is_elig,
            "min_pct": min_pct,
        }
        pairs_result[key] = item
        pairs_list.append(item)

    # Agrégat rétrocompatible par catégorie
    result = {}
    eligible_classes = []
    for cl in categories:
        if s1 in (1, 2):
            q1_ids = [r[0] for r in c.execute("SELECT id FROM questions WHERE id > 0 AND classe = ? AND COALESCE(status, 'validated') = 'validated' AND cible IN (0, ?)", (cl, s1)).fetchall()]
        else:
            q1_ids = [r[0] for r in c.execute("SELECT id FROM questions WHERE id > 0 AND classe = ? AND COALESCE(status, 'validated') = 'validated'", (cl,)).fetchall()]
        if s2 in (1, 2):
            q2_ids = [r[0] for r in c.execute("SELECT id FROM questions WHERE id > 0 AND classe = ? AND COALESCE(status, 'validated') = 'validated' AND cible IN (0, ?)", (cl, s2)).fetchall()]
        else:
            q2_ids = [r[0] for r in c.execute("SELECT id FROM questions WHERE id > 0 AND classe = ? AND COALESCE(status, 'validated') = 'validated'", (cl,)).fetchall()]

        t1, t2 = len(q1_ids), len(q2_ids)
        c1 = sum(1 for qid in q1_ids if qid in a1)
        c2 = sum(1 for qid in q2_ids if qid in a2)
        pct1 = round((c1 / t1) * 100.0, 1) if t1 > 0 else 0.0
        pct2 = round((c2 / t2) * 100.0, 1) if t2 > 0 else 0.0
        is_elig = (t1 > 0 and t2 > 0 and pct1 >= min_pct and pct2 >= min_pct)
        if is_elig:
            eligible_classes.append(cl)
        result[str(cl)] = {
            "classe": cl,
            "p1_answered": c1,
            "p1_total": t1,
            "p1_pct": pct1,
            "p2_answered": c2,
            "p2_total": t2,
            "p2_pct": pct2,
            "eligible": is_elig,
            "min_pct": min_pct,
        }

    return {
        "p1_id": p1_id,
        "p2_id": p2_id,
        "min_pct": min_pct,
        "pairs": pairs_result,
        "pairs_list": pairs_list,
        "eligible_pairs": eligible_pairs,
        "categories": result,
        "eligible_classes": eligible_classes,
        "has_any_eligible_category": len(eligible_pairs) > 0,
        "identity_only_mode": len(eligible_pairs) == 0,
    }


def calculate_affinity(profile1_id, profile2_id, allowed_classes=None, mode_restitution="percentage", allowed_private_classes=None):
    conn = get_db()
    c = conn.cursor()
    
    # 1. Vérifier l'existence des profils
    c.execute("SELECT * FROM profiles WHERE id = ?", (profile1_id,))
    p1 = c.fetchone()
    c.execute("SELECT * FROM profiles WHERE id = ?", (profile2_id,))
    p2 = c.fetchone()
    
    if not p1 or not p2:
        conn.close()
        return {"error": "L'un des profils n'existe pas."}
    
    if profile1_id == profile2_id:
        conn.close()
        return {"error": "Impossible de comparer un profil avec lui-même."}

    # Règle Affinity : un administrateur n'a pas de fiche d'identité et ne peut pas faire l'objet d'un match
    if p1["role"] == "admin" or p2["role"] == "admin":
        conn.close()
        return {
            "error": "ADMIN_NON_MATCHABLE",
            "message": "Un compte administrateur supervise la plateforme et ne peut pas participer à un calcul d'affinité."
        }
    
    # 2. Vérifier que la fiche d'identité est renseignée (RÈGLE ESSENTIELLE D'AFFINITY.DOCX)
    c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (profile1_id,))
    id1 = c.fetchone()
    c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (profile2_id,))
    id2 = c.fetchone()
    
    def is_card_valid(card, pid):
        if not card:
            return False
        p_sexe = card["sexe"] or 0
        return bool(p_sexe in (1, 2) and card["date_naissance"] and (card["habite_commune"] or card["ville"]))
    
    p1_valid = is_card_valid(id1, profile1_id)
    p2_valid = is_card_valid(id2, profile2_id)
    if not p1_valid or not p2_valid:
        conn.close()
        return {
            "error": "FICHE_MANQUANTE",
            "message": "Selon les règles d'Affinity, chaque profil doit obligatoirement avoir complété sa fiche d'identité (sexe, date de naissance, ville) pour débloquer le calcul d'affinités.",
            "profile1_complete": p1_valid,
            "profile2_complete": p2_valid
        }
    
    # 3. Récupérer toutes les réponses des deux profils
    c.execute("""
        SELECT a.profile_id, a.question_id, a.axis, a.value, COALESCE(a.is_private, 0) as is_private,
               q.thematique, q.sujet, q.classe, q.cible, q.type, q.texte, q.pack_id, q.config_reponses, p.nom as pack_nom
        FROM answers a
        JOIN questions q ON a.question_id = q.id
        LEFT JOIN question_packs p ON q.pack_id = p.id
        WHERE a.profile_id IN (?, ?) AND q.id > 0
    """, (profile1_id, profile2_id))
    rows = c.fetchall()
    
    # Indexer les réponses par (question_id, axis)
    p1_answers = {}
    p2_answers = {}
    p1_private_qids = set()
    p2_private_qids = set()
    questions_meta = {}
    
    for r in rows:
        qid = r["question_id"]
        axis = r["axis"]
        val = r["value"]
        pid = r["profile_id"]
        is_priv = bool(r["is_private"])
        questions_meta[qid] = {
            "id": qid,
            "thematique": r["thematique"],
            "sujet": r["sujet"],
            "classe": r["classe"],
            "cible": int(r["cible"] or 0),
            "type": r["type"],
            "texte": r["texte"],
            "pack_id": r["pack_id"],
            "config_reponses": r["config_reponses"],
            "pack_nom": r["pack_nom"] or f"Jeu {r['pack_id'] or 1}"
        }
        if pid == profile1_id:
            p1_answers[(qid, axis)] = val
            if is_priv:
                p1_private_qids.add(qid)
        else:
            p2_answers[(qid, axis)] = val
            if is_priv:
                p2_private_qids.add(qid)
            
    # Calcul des concordances
    common_questions = set(qid for (qid, _) in p1_answers.keys()).intersection(set(qid for (qid, _) in p2_answers.keys()))

    # Filtrer par couples Jeu/Catégorie ("pack_id:classe") ou par catégories simples (rétrocompatibilité)
    if allowed_classes is not None and allowed_classes != "ALL":
        try:
            if isinstance(allowed_classes, str):
                allowed_classes = json.loads(allowed_classes)
            allowed_pair_set = set()
            allowed_class_set = set()
            for x in allowed_classes:
                sx = str(x).strip()
                if ":" in sx:
                    pk_s, cl_s = sx.split(":", 1)
                    if pk_s.strip().isdigit() and cl_s.strip().isdigit():
                        allowed_pair_set.add((int(pk_s.strip()), int(cl_s.strip())))
                elif sx.isdigit():
                    allowed_class_set.add(int(sx))
            common_questions = set(
                qid for qid in common_questions
                if (int(questions_meta[qid].get("pack_id") or 1), int(questions_meta[qid]["classe"])) in allowed_pair_set
                or int(questions_meta[qid]["classe"]) in allowed_class_set
            )
        except Exception:
            pass
    
    c1 = (id1["habite_commune"] or id1["ville"] or "") if id1 else ""
    c2 = (id2["habite_commune"] or id2["ville"] or "") if id2 else ""
    dist = calculate_distance_km(c1, c2)
    identity_compat = evaluate_identity_compatibility(profile1_id, profile2_id, conn)

    if not common_questions:
        is_identity_only = (allowed_classes is not None and allowed_classes != "ALL" and len(allowed_classes) == 0)
        id_score = identity_compat.get("compatibility_score", 0) if isinstance(identity_compat, dict) else 0
        empty_msg = (
            "Aucune catégorie n'atteint 50% de réponses chez les deux membres : le match porte uniquement sur les questions d'identité (Catégorie 8)."
            if is_identity_only
            else "Aucune question commune dans le périmètre retenu. Les deux profils doivent répondre à des questionnaires communs pour évaluer leur affinité."
        )
        conn.close()
        return {
            "profile1": {
                "id": p1["id"],
                "pseudo": p1["pseudo"],
                "ville": c1,
                "identite": dict(id1) if id1 else {}
            },
            "profile2": {
                "id": p2["id"],
                "pseudo": p2["pseudo"],
                "ville": c2,
                "identite": dict(id2) if id2 else {}
            },
            "score_global": id_score if is_identity_only else 0,
            "identity_only": is_identity_only,
            "total_questions_communes": 0,
            "questions_evaluees": 0,
            "distance_km": dist,
            "axes": {"G": None, "V": None, "A": None, "DP_synergy": None},
            "thematiques": {},
            "sujets": {},
            "questions_details": [],
            "restitution_mode": mode_restitution,
            "points_de_fusion": [],
            "zones_de_vigilance": [],
            "incompatibilites": [],
            "identity_compatibility": identity_compat,
            "message": empty_msg
        }
        
    score_details_thematique = {}
    score_details_sujet = {}
    questions_details = []
    points_de_fusion = []
    zones_de_vigilance = []
    incompatibilites = []

    
    total_weights = 0
    accumulated_score = 0
    
    axis_scores = {
        "G": {"sum": 0, "count": 0},
        "V": {"sum": 0, "count": 0},
        "A": {"sum": 0, "count": 0},
        "DP_synergy": {"sum": 0, "count": 0} # Découverte P1 vs Partage P2 et Découverte P2 vs Partage P1
    }
    
    # Fonction de distance d'échelle (0 à 5, 9=Pas du tout/Jamais)
    def normalize_val(v):
        # 0 = pas de réponse -> ignoré
        # 1 à 5 : échelle progressive
        # 9 : pas du tout / jamais / impossible -> valeur 0 sur une échelle de désir/fréquence
        if v == 9:
            return 0.0
        return float(v)

    def compute_axis_similarity(v1, v2):
        if v1 == 0 or v2 == 0:
            return None # non répondu
        if v1 == v2:
            return 1.0
        # Opposition stricte avec le code 9 (refus / impossible / jamais)
        if v1 == 9 or v2 == 9:
            other = v2 if v1 == 9 else v1
            if other >= 3:
                return 0.0
            return 0.20 if other == 1 else 0.05
        # Échelle 1 à 5 (écart max 4) : courbe plus sévère (diff=1 -> ~65%, diff=2 -> ~41%, diff=3 -> ~19%, diff=4 -> 0%)
        diff = abs(float(v1) - float(v2))
        return max(0.0, 1.0 - (diff / 4.0) ** 0.75)

    def compute_g_similarity(v1, v2):
        # 0 = non répondu ; 1=J'aime, 2=Je n'aime pas, 3=Sans plus, 4=J'adore, 5=Je déteste, 6=Allergique, 7=Inconnu
        if v1 in (0, 7) or v2 in (0, 7):
            return None
        if v1 == v2:
            return 1.0
        # Position sémantique de -1.0 (rejet/allergie) à +1.0 (j'adore)
        sem_pos = {4: 1.0, 1: 0.65, 3: 0.0, 2: -0.65, 5: -0.95, 6: -1.0}
        if v1 in sem_pos and v2 in sem_pos:
            d = abs(sem_pos[v1] - sem_pos[v2]) / 2.0
            return max(0.0, 1.0 - d ** 0.80)
        return compute_axis_similarity(v1, v2)

    for qid in common_questions:
        q = questions_meta[qid]
        th = q["thematique"]
        if th not in score_details_thematique:
            score_details_thematique[th] = {"sum": 0.0, "weight": 0.0, "items": []}
            
        q_sim_sum = 0.0
        q_weight = 1.0 # Poids de base
        
        # Les catégories intimes/privées ont un poids renforcé pour l'affinité profonde
        if q["classe"] in [3, 4, 5]:
            q_weight = 1.2
            
        q_axes_evaluated = 0
        
        if q["type"] == "G":
            v1 = p1_answers.get((qid, "G"), 0)
            v2 = p2_answers.get((qid, "G"), 0)
            sim = compute_g_similarity(v1, v2)
            if sim is not None:
                q_sim_sum += sim
                q_axes_evaluated += 1
                axis_scores["G"]["sum"] += sim
                axis_scores["G"]["count"] += 1
                
        elif q["type"] in ("MULTI", "M"):
            enabled_axes = resolve_question_enabled_axes(q)
            # 1. Comparaison Vécu (V)
            if "V" in enabled_axes:
                v1_v = p1_answers.get((qid, "V"), 0)
                v2_v = p2_answers.get((qid, "V"), 0)
                sim_v = compute_axis_similarity(v1_v, v2_v)
                if sim_v is not None:
                    q_sim_sum += sim_v * 0.7 # Vécu passé
                    q_axes_evaluated += 0.7
                    axis_scores["V"]["sum"] += sim_v
                    axis_scores["V"]["count"] += 1

            # 2. Comparaison Actuel (A)
            if "A" in enabled_axes:
                v1_a = p1_answers.get((qid, "A"), 0)
                v2_a = p2_answers.get((qid, "A"), 0)
                sim_a = compute_axis_similarity(v1_a, v2_a)
                if sim_a is not None:
                    q_sim_sum += sim_a * 1.0 # Actuel présent
                    q_axes_evaluated += 1.0
                    axis_scores["A"]["sum"] += sim_a
                    axis_scores["A"]["count"] += 1

            # 3. Synergie croisée Découverte / Partage (D & P) : Cœur de l'algorithme Affinity !
            p1_d = p1_answers.get((qid, "D"), 0) if "D" in enabled_axes else 0
            p2_p = p2_answers.get((qid, "P"), 0) if "P" in enabled_axes else 0
            p2_d = p2_answers.get((qid, "D"), 0) if "D" in enabled_axes else 0
            p1_p = p1_answers.get((qid, "P"), 0) if "P" in enabled_axes else 0
            
            def eval_dp_pair(desire, share):
                if desire == 0 or share == 0:
                    return None
                # Opposition franche (refus / frein fort vs attente forte)
                if (desire == 9 and share >= 3) or (share == 9 and desire >= 3):
                    return 0.0
                if (desire == 1 and share == 5) or (share == 1 and desire == 5):
                    return 0.0
                # Synergies graduées (3 = neutre / toléré, 4 = souhaité, 5 = indispensable)
                pair = tuple(sorted((int(desire), int(share))))
                if pair == (5, 5):
                    return 1.0
                if pair == (4, 5):
                    return 0.88
                if pair == (4, 4):
                    return 0.80
                if pair == (3, 3):
                    return 0.55
                if pair == (3, 4):
                    return 0.62
                if pair == (3, 5):
                    return 0.45
                return compute_axis_similarity(desire, share)

            if "D" in enabled_axes and "P" in enabled_axes:
                syn1 = eval_dp_pair(p1_d, p2_p)
                syn2 = eval_dp_pair(p2_d, p1_p)
                synergies = [s for s in [syn1, syn2] if s is not None]
                if synergies:
                    avg_syn = sum(synergies) / len(synergies)
                    q_sim_sum += avg_syn * 1.2 # Bonus relationnel
                    q_axes_evaluated += 1.2
                    axis_scores["DP_synergy"]["sum"] += avg_syn
                    axis_scores["DP_synergy"]["count"] += 1
            elif "P" in enabled_axes:
                sim_p = compute_axis_similarity(p1_p, p2_p)
                if sim_p is not None:
                    q_sim_sum += sim_p * 1.1
                    q_axes_evaluated += 1.1
                    axis_scores["DP_synergy"]["sum"] += sim_p
                    axis_scores["DP_synergy"]["count"] += 1
            elif "D" in enabled_axes:
                sim_d = compute_axis_similarity(p1_d, p2_d)
                if sim_d is not None:
                    q_sim_sum += sim_d * 1.0
                    q_axes_evaluated += 1.0
                    axis_scores["DP_synergy"]["sum"] += sim_d
                    axis_scores["DP_synergy"]["count"] += 1

        if q_axes_evaluated > 0:
            q_final_score = q_sim_sum / q_axes_evaluated
            score_details_thematique[th]["sum"] += q_final_score * q_weight
            score_details_thematique[th]["weight"] += q_weight

            # Agrégation par sujet sous chaque thématique
            suj = q["sujet"] or "Général"
            if th not in score_details_sujet:
                score_details_sujet[th] = {}
            if suj not in score_details_sujet[th]:
                score_details_sujet[th][suj] = {"sum": 0.0, "weight": 0.0, "count": 0}
            score_details_sujet[th][suj]["sum"] += q_final_score * q_weight
            score_details_sujet[th][suj]["weight"] += q_weight
            score_details_sujet[th][suj]["count"] += 1

            # Réponses individuelles de chaque profil pour le détail question par question
            p1_q_ans = {}
            p2_q_ans = {}
            q_enabled_axes = resolve_question_enabled_axes(q)
            if q["type"] == "G":
                if (qid, "G") in p1_answers: p1_q_ans["G"] = p1_answers[(qid, "G")]
                if (qid, "G") in p2_answers: p2_q_ans["G"] = p2_answers[(qid, "G")]
            else:
                for ax in q_enabled_axes:
                    if (qid, ax) in p1_answers: p1_q_ans[ax] = p1_answers[(qid, ax)]
                    if (qid, ax) in p2_answers: p2_q_ans[ax] = p2_answers[(qid, ax)]

            p1_is_priv = qid in p1_private_qids
            p2_is_priv = qid in p2_private_qids
            p1_priv_masked = False
            p2_priv_masked = False

            if allowed_private_classes is not None and allowed_private_classes != "ALL":
                if allowed_private_classes == "NONE":
                    priv_allowed_set = set()
                elif isinstance(allowed_private_classes, dict):
                    priv_allowed_set = {int(k) for k, v in allowed_private_classes.items() if v}
                else:
                    try:
                        priv_allowed_set = {int(x) for x in allowed_private_classes}
                    except Exception:
                        priv_allowed_set = set()
                if p2_is_priv and int(q["classe"] or 1) not in priv_allowed_set:
                    p2_q_ans = {}
                    p2_priv_masked = True
                if p1_is_priv and int(q["classe"] or 1) not in priv_allowed_set:
                    p1_q_ans = {}
                    p1_priv_masked = True

            questions_details.append({
                "id": qid,
                "texte": q["texte"],
                "thematique": th,
                "sujet": suj,
                "classe": q["classe"],
                "cible": q.get("cible", 0),
                "type": q["type"],
                "pack_id": q.get("pack_id", 1),
                "pack_nom": q.get("pack_nom", "Jeu 1"),
                "config_reponses": q.get("config_reponses"),
                "scale_profile": resolve_question_scale_profile(q),
                "enabled_axes": q_enabled_axes,
                "score": round(q_final_score * 100, 1),
                "p1_answers": p1_q_ans,
                "p2_answers": p2_q_ans,
                "p1_is_private": p1_is_priv,
                "p2_is_private": p2_is_priv,
                "p1_private_masked": p1_priv_masked,
                "p2_private_masked": p2_priv_masked
            })
            
            accumulated_score += q_final_score * q_weight
            total_weights += q_weight
            
            # Détection point de fusion (affinité >= 85%) ou zone de vigilance (<= 35%)
            item_report = {
                "id": qid,
                "classe": q["classe"],
                "sujet": q["sujet"],
                "thematique": q["thematique"],
                "score": round(q_final_score * 100, 1),
                "texte": q["texte"]
            }
            if q_final_score >= 0.85:
                points_de_fusion.append(item_report)
            elif q_final_score <= 0.35:
                zones_de_vigilance.append(item_report)

            # Détection stricte des incompatibilités : Déteste / Allergique / Impossible alors que aimé / souhaité par l'autre
            incompat_reason = None
            p1_name = p1["pseudo"]
            p2_name = p2["pseudo"]
            if q["type"] == "G":
                v1_g = p1_answers.get((qid, "G"), 0)
                v2_g = p2_answers.get((qid, "G"), 0)
                g_lbls = {1: "J’aime", 2: "Je n’aime pas", 3: "Sans plus", 4: "J’adore", 5: "Je déteste", 6: "Allergique", 7: "Inconnu"}
                if v1_g in (5, 6) and v2_g in (1, 4):
                    incompat_reason = f"{p1_name} : {g_lbls[v1_g]} ⇄ {p2_name} : {g_lbls[v2_g]}"
                elif v2_g in (5, 6) and v1_g in (1, 4):
                    incompat_reason = f"{p2_name} : {g_lbls[v2_g]} ⇄ {p1_name} : {g_lbls[v1_g]}"
            else:
                v1_a = p1_answers.get((qid, "A"), 0) if "A" in q_enabled_axes else 0
                v2_a = p2_answers.get((qid, "A"), 0) if "A" in q_enabled_axes else 0
                v1_d = p1_answers.get((qid, "D"), 0) if "D" in q_enabled_axes else 0
                v2_d = p2_answers.get((qid, "D"), 0) if "D" in q_enabled_axes else 0
                v1_p = p1_answers.get((qid, "P"), 0) if "P" in q_enabled_axes else 0
                v2_p = p2_answers.get((qid, "P"), 0) if "P" in q_enabled_axes else 0
                p1_excl_p = get_axis_label_raw(q, "P", 9)
                p2_excl_p = get_axis_label_raw(q, "P", 9)
                p1_excl_d = get_axis_label_raw(q, "D", 9)
                p2_excl_d = get_axis_label_raw(q, "D", 9)
                if v1_p == 9 and v2_d in (4, 5, 6, 7, 8):
                    incompat_reason = f"{p1_name} : Chez l'autre « {p1_excl_p} » ⇄ {p2_name} : {get_axis_label_raw(q, 'D', v2_d)}"
                elif v1_p == 9 and v2_a in (3, 4, 5, 6, 7, 8):
                    incompat_reason = f"{p1_name} : Chez l'autre « {p1_excl_p} » ⇄ {p2_name} : Actuel « {get_axis_label_raw(q, 'A', v2_a)} »"
                elif v1_d == 9 and v2_p in (4, 5, 6, 7, 8):
                    incompat_reason = f"{p1_name} : Au futur « {p1_excl_d} » ⇄ {p2_name} : Chez l'autre « {get_axis_label_raw(q, 'P', v2_p)} »"
                elif v2_p == 9 and v1_d in (4, 5, 6, 7, 8):
                    incompat_reason = f"{p2_name} : Chez l'autre « {p2_excl_p} » ⇄ {p1_name} : {get_axis_label_raw(q, 'D', v1_d)}"
                elif v2_p == 9 and v1_a in (3, 4, 5, 6, 7, 8):
                    incompat_reason = f"{p2_name} : Chez l'autre « {p2_excl_p} » ⇄ {p1_name} : Actuel « {get_axis_label_raw(q, 'A', v1_a)} »"
                elif v2_d == 9 and v1_p in (4, 5, 6, 7, 8):
                    incompat_reason = f"{p2_name} : Au futur « {p2_excl_d} » ⇄ {p1_name} : Chez l'autre « {get_axis_label_raw(q, 'P', v1_p)} »"

            if incompat_reason:
                incompatibilites.append({
                    "id": qid,
                    "classe": q["classe"],
                    "sujet": q["sujet"],
                    "thematique": q["thematique"],
                    "score": round(q_final_score * 100, 1),
                    "texte": q["texte"],
                    "reason": incompat_reason,
                    "p1_is_private": p1_is_priv,
                    "p2_is_private": p2_is_priv
                })

    raw_global_percent = (accumulated_score / total_weights) * 100 if total_weights > 0 else 0
    incomp_ratio = (len(incompatibilites) / len(questions_details)) if questions_details else 0.0
    incomp_malus = min(30.0, incomp_ratio * 180.0)
    global_score_percent = round(max(0.0, raw_global_percent - incomp_malus), 1)
    
    # Détail par thématique
    thematiques_report = {}
    for th, data in score_details_thematique.items():
        if data["weight"] > 0:
            thematiques_report[th] = round((data["sum"] / data["weight"]) * 100, 1)

    # Détail par sujet au sein de chaque thématique
    sujets_report = {}
    for th, s_dict in score_details_sujet.items():
        sujets_report[th] = {}
        for s_name, s_val in s_dict.items():
            if s_val["weight"] > 0:
                sujets_report[th][s_name] = round((s_val["sum"] / s_val["weight"]) * 100, 1)

    # Détail par axe temporel/relationnel
    axis_report = {}
    for ax, val in axis_scores.items():
        axis_report[ax] = round((val["sum"] / val["count"]) * 100, 1) if val["count"] > 0 else None

    c1 = (id1["habite_commune"] or id1["ville"] or "") if id1 else ""
    c2 = (id2["habite_commune"] or id2["ville"] or "") if id2 else ""
    dist = calculate_distance_km(c1, c2)
    # Charger les explications complémentaires des deux membres (en respectant strictement la confidentialité)
    c.execute("SELECT profile_id, question_id, note FROM answer_notes WHERE profile_id IN (?, ?) AND TRIM(note) != ''", (profile1_id, profile2_id))
    notes_p1 = {}
    notes_p2 = {}
    for nr in c.fetchall():
        if int(nr["profile_id"]) == int(profile1_id):
            notes_p1[int(nr["question_id"])] = nr["note"]
        else:
            notes_p2[int(nr["question_id"])] = nr["note"]

    conn.close()

    # Filtrage du détail question par question selon le mode de restitution retenu pour chaque catégorie
    final_questions_details = []
    restitution_dict = {}
    if isinstance(mode_restitution, dict):
        restitution_dict = {str(k): str(v).lower() for k, v in mode_restitution.items()}
    elif isinstance(mode_restitution, str):
        try:
            parsed_m = json.loads(mode_restitution)
            if isinstance(parsed_m, dict):
                restitution_dict = {str(k): str(v).lower() for k, v in parsed_m.items()}
        except Exception:
            pass

    for qd in questions_details:
        q_pk = str(qd.get("pack_id", 1))
        q_cl = str(qd.get("classe", 1))
        q_pair = f"{q_pk}:{q_cl}"
        if restitution_dict:
            cl_mode = restitution_dict.get(q_pair) or restitution_dict.get(q_cl, "percentage")
        elif str(mode_restitution).lower() == "detail":
            cl_mode = "detail"
        else:
            cl_mode = "percentage"

        if cl_mode == "detail":
            qid_int = int(qd.get("id", 0))
            if not qd.get("p1_private_masked") and notes_p1.get(qid_int):
                qd["note_p1"] = notes_p1[qid_int]
            if not qd.get("p2_private_masked") and notes_p2.get(qid_int):
                qd["note_p2"] = notes_p2[qid_int]
            final_questions_details.append(qd)

    return {
        "profile1": {"id": p1["id"], "pseudo": p1["pseudo"], "ville": c1, "identite": dict(id1) if id1 else {}},
        "profile2": {"id": p2["id"], "pseudo": p2["pseudo"], "ville": c2, "identite": dict(id2) if id2 else {}},
        "score_global": global_score_percent,
        "distance_km": dist,
        "questions_evaluees": len(common_questions),
        "thematiques": thematiques_report,
        "sujets": sujets_report,
        "questions_details": final_questions_details,
        "restitution_mode": mode_restitution,
        "axes": axis_report,
        "points_de_fusion": sorted(points_de_fusion, key=lambda x: x["score"], reverse=True)[:5],
        "zones_de_vigilance": sorted(zones_de_vigilance, key=lambda x: x["score"])[:5],
        "incompatibilites": sorted(incompatibilites, key=lambda x: x["score"]),
        "identity_compatibility": identity_compat
    }


# ==========================================
# ASSISTANT IA D'EXPLORATION DE MATCH & SIMULATION ADMIN
# ==========================================
_AI_G_LABELS = {
    1: "J'aime",
    2: "Je n'aime pas",
    3: "Sans plus",
    4: "J'adore",
    5: "Je déteste",
    6: "Allergique",
    7: "Inconnu"
}

_AI_VA_LABELS = {
    1: "Peu",
    2: "Régulièrement",
    3: "Souvent",
    4: "Très souvent",
    5: "Accro",
    9: "Jamais"
}

_AI_DP_LABELS = {
    1: "Me gêne",
    2: "Faire plaisir",
    3: "Ne gêne pas",
    4: "J'en ai envie",
    5: "Obligatoire",
    9: "Impossible"
}

_AI_CLASS_NAMES = {
    1: "Catégorie 1 (Au quotidien)",
    2: "Catégorie 2 (Personnelles)",
    3: "Catégorie 3 (Intimes)",
    4: "Catégorie 4 (Privées)",
    5: "Catégorie 5 (A caractère sexuel)",
    9: "Catégorie 9 (Interdits / Fantasmes)"
}

_AI_STOPWORDS = {
    "le", "la", "les", "un", "une", "des", "du", "de", "d", "l", "a", "au", "aux", "en", "et", "ou",
    "est", "sont", "il", "elle", "ils", "elles", "on", "nous", "vous", "ce", "cet", "cette", "ces",
    "que", "qui", "quoi", "quel", "quelle", "quels", "quelles", "comment", "pourquoi", "quand",
    "combien", "y", "t", "dans", "sur", "pour", "par", "avec", "sans", "chez", "mon", "ma", "mes",
    "son", "sa", "ses", "notre", "nos", "votre", "vos", "leur", "leurs", "je", "tu", "se", "me", "te",
    "ne", "pas", "plus", "moins", "tres", "trop", "peu", "bien", "mal", "tout", "tous", "toute",
    "toutes", "autre", "autres", "membre", "personne", "question", "questions", "reponse", "reponses",
    "repondu", "dit", "pense", "penses", "penser", "faire", "fait", "fais", "faites", "avoir", "etre",
    "aime", "aimes", "aimez", "aimer", "aimait", "aimerait", "prefere", "preferes", "veux", "veut",
    "voulez", "souhaite", "souhaites", "dis", "peux", "savoir", "connais", "connait", "sujet", "theme",
    "reponds", "repondre", "repondez", "ecoute", "comprends", "comprendre", "hors", "precise", "preciser",
    "explique", "expliquer", "developpe", "developper", "merci", "bonjour", "salut", "coucou", "stp", "svp",
    "plait", "vraiment", "justement", "daccord", "accord"
}

_AI_SYNONYM_GROUPS = [
    {"manger", "cuisine", "cuisiner", "aliment", "alimentation", "nourriture", "repas", "gastronomie", "plat", "plats", "gout", "gouts"},
    {"legume", "legumes", "tomate", "carotte", "courgette", "salade", "potager", "vert"},
    {"fruit", "fruits", "pomme", "fraise", "banane", "orange", "poire", "cerise"},
    {"viande", "viandes", "boeuf", "poulet", "porc", "agneau", "canard", "charcuterie", "abat"},
    {"poisson", "poissons", "crustace", "crustaces", "saumon", "crevette", "huitre", "moule", "thon"},
    {"fromage", "fromages", "chevre", "laitier", "camembert", "brie", "comte", "gruyere", "emmental", "roquefort", "munster", "raclette", "fondue", "parmesan", "mozzarella"},
    {"dessert", "desserts", "patisserie", "patisseries", "douceur", "douceurs", "chocolat", "gateau", "glace"},
    {"boisson", "boissons", "boire", "alcool", "alcools", "vin", "biere", "cocktail", "aperitif", "cafe", "the", "infusion"},
    {"sport", "sportif", "sportive", "exercice", "courir", "course", "velo", "natation", "fitness", "musculation", "marche", "randonnee"},
    {"culture", "media", "medias", "cinema", "film", "films", "serie", "series", "tele", "television", "theatre", "expo", "musee"},
    {"musique", "chanson", "concert", "danse", "danser", "instrument", "chanter"},
    {"livre", "livres", "lire", "lecture", "roman", "bd"},
    {"voyage", "voyager", "voyages", "vacance", "vacances", "mer", "montagne", "camping", "avion", "etranger", "balade", "nature"},
    {"sexe", "sexuel", "sexuelle", "sexuelles", "sexuels", "sexuellement", "sexualite", "erotique", "orgasme", "libido", "fantasme", "fantasmes", "triolisme", "echangisme", "libertin", "libertinage", "fellation", "cunnilingus", "sodomie", "masturbation", "fetichisme", "bdsm", "candaulisme"},
    {"intime", "intimite", "sensuel", "sensuelle", "plaisir", "desir", "calin", "tendresse", "baiser"},
    {"couple", "amoureux", "amoureuse", "fidele", "fidelite", "jaloux", "jalousie", "engagement", "mariage"},
    {"famille", "enfant", "enfants", "parent", "parents", "bebe"},
    {"caractere", "personnalite", "comportement", "humour", "rire", "calme", "timide", "sociable", "colere", "patience", "qualite", "defaut"},
    {"sortie", "sorties", "ami", "amis", "soiree", "soirees", "fete", "restaurant", "bar"},
    {"menage", "domestique", "domestiques", "repassage", "lessive", "tache", "taches", "maison"},
    {"animal", "animaux", "chien", "chat"},
    {"age", "naissance", "anniversaire"},
    {"ville", "habite", "habiter", "region", "commune", "adresse", "localisation", "distance"},
    {"physique", "taille", "poids", "cheveux", "yeux", "style", "look", "corpulence", "origine", "origines"}
]

# Liens connexes élargis : permet de relier un aliment précis à la cuisine/alimentation, un loisir à sa thématique, etc.
_AI_RELATED_DOMAINS = [
    {"fromage", "legume", "fruit", "viande", "poisson", "dessert", "boisson", "alimentation", "cuisine", "cuisiner", "manger", "repas", "gastronomie", "gouts", "restaurant"},
    {"sport", "balade", "nature", "randonnee", "activites", "voyage", "mer", "montagne"},
    {"cinema", "musique", "livre", "lecture", "theatre", "culture", "medias", "sortie", "concert"},
    {"sexe", "sexualite", "sexuellement", "intime", "intimite", "sensuel", "erotique", "fantasme", "triolisme", "echangisme", "fellation", "cunnilingus", "sodomie", "masturbation"},
    {"tendresse", "calin", "couple", "fidelite", "jalousie", "engagement", "mariage"},
    {"menage", "repassage", "lessive", "cuisine", "domestique", "maison"}
]

_AI_SEXUAL_PHRASES = (
    "faire l amour", "rapport sexuel", "rapports sexuels", "plan a trois", "a trois",
    "plus de trois", "triolisme", "sexuellement", "sexualite", "sexuel", "sexuelle",
    "sexuels", "sexuelles", "sexe", "erotique", "orgasme", "libido", "fellation",
    "cunnilingus", "anulingus", "sodomie", "masturbation", "masturber", "echangisme",
    "libertin", "libertinage", "candaulisme", "bdsm", "fantasme", "fantasmes",
    "sex toys", "sex-toys", "sextoy", "soumission", "domination", "voyeurisme", "exhibitionnisme",
    "coucher avec"
)


def _ai_extract_phrases_and_intent(q_norm: str):
    """Détecte les expressions composées et si la question porte sur la sexualité/intimité explicite."""
    is_sexual = False
    phrase_bonuses = []
    for ph in _AI_SEXUAL_PHRASES:
        if re.search(r"\b" + re.escape(ph) + r"\b", q_norm):
            is_sexual = True
            phrase_bonuses.append(ph)
    for ph_gen in ("romans d amour", "films d amour", "coup de foudre", "vie de couple", "premier rendez vous", "premier baiser"):
        if re.search(r"\b" + re.escape(ph_gen) + r"\b", q_norm):
            phrase_bonuses.append(ph_gen)
    return is_sexual, phrase_bonuses


def _ai_strip_accents(text: str) -> str:
    if not text:
        return ""
    norm = unicodedata.normalize("NFKD", str(text))
    return "".join(ch for ch in norm if not unicodedata.combining(ch))


def _ai_tokenize(text: str, keep_stopwords: bool = False):
    clean = _ai_strip_accents(text).lower()
    raw_tokens = re.findall(r"[a-z0-9]{2,}", clean)
    tokens = []
    for tok in raw_tokens:
        if not keep_stopwords and tok in _AI_STOPWORDS:
            continue
        tokens.append(tok)
        if len(tok) > 4 and tok.endswith(("s", "x")):
            tokens.append(tok[:-1])
    return tokens


def _ai_expand_tokens(tokens):
    expanded = set(tokens)
    for tok in list(tokens):
        for grp in _AI_SYNONYM_GROUPS:
            if tok in grp:
                expanded.update(grp)
    return expanded


def _ai_expand_related_domains(tokens):
    related = set()
    expanded = _ai_expand_tokens(tokens)
    for tok in expanded:
        for dom in _AI_RELATED_DOMAINS:
            if tok in dom:
                related.update(dom)
    related.difference_update(expanded)
    return related


def _ai_has_token_or_phrase(tokens_set: set, text_norm: str, candidates) -> bool:
    for c in candidates:
        if " " in c:
            if re.search(r"\b" + re.escape(c) + r"\b", text_norm):
                return True
        else:
            if c in tokens_set or re.search(r"\b" + re.escape(c) + r"\b", text_norm):
                return True
    return False


def _ai_calc_age(date_naissance: str):
    if not date_naissance:
        return None
    s = str(date_naissance).strip()
    for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            dob = datetime.strptime(s[:10], fmt)
            today = datetime.now()
            return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
        except Exception:
            continue
    return None


def _ai_parse_class_modes(classes_raw, restitution_raw):
    """Construit le mapping {classe_int: 'detail'|'percentage'} autorisé."""
    all_classes = [1, 2, 3, 4, 5, 9]
    if classes_raw in (None, "ALL"):
        allowed = list(all_classes)
    else:
        parsed = classes_raw
        if isinstance(classes_raw, str):
            try:
                parsed = json.loads(classes_raw)
            except Exception:
                parsed = all_classes
        if parsed == "ALL":
            allowed = list(all_classes)
        elif isinstance(parsed, list):
            allowed = []
            for x in parsed:
                try:
                    cl_num = int(str(x).split(":")[-1])
                    if cl_num not in allowed:
                        allowed.append(cl_num)
                except Exception:
                    pass
        else:
            allowed = list(all_classes)

    rest_dict = {}
    default_mode = "percentage"
    if isinstance(restitution_raw, dict):
        rest_dict = {str(k): str(v).lower() for k, v in restitution_raw.items()}
    elif isinstance(restitution_raw, str):
        r_str = restitution_raw.strip()
        if r_str.startswith("{"):
            try:
                parsed_r = json.loads(r_str)
                if isinstance(parsed_r, dict):
                    rest_dict = {str(k): str(v).lower() for k, v in parsed_r.items()}
            except Exception:
                pass
        elif r_str.lower() in ("detail", "percentage"):
            default_mode = r_str.lower()

    modes = {}
    for cl in allowed:
        cl_s = str(cl)
        if cl_s in rest_dict:
            m = rest_dict[cl_s]
        else:
            suffix = f":{cl_s}"
            matched_modes = [v for k, v in rest_dict.items() if k.endswith(suffix)]
            if "detail" in matched_modes:
                m = "detail"
            elif matched_modes:
                m = matched_modes[0]
            else:
                m = default_mode
        modes[cl] = "detail" if m == "detail" else "percentage"
    return modes


def _resolve_match_scope_for_ai(c, viewer_id: int, target_id: int, match_id=None):
    """
    Vérifie qu'un match accepté (non discret) relie viewer_id et target_id,
    se réfère au dernier match (ou match_id) et agrège TOUS les périmètres et
    autorisations (restitution, IA, réponses privées) accordés sur l'ensemble des matchs acceptés.
    """
    c.execute("""
        SELECT * FROM match_requests
        WHERE status = 'accepted'
          AND (is_admin_discreet = 0 OR is_admin_discreet IS NULL)
          AND ((sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?))
        ORDER BY COALESCE(responded_at, created_at) DESC, id DESC
    """, (viewer_id, target_id, target_id, viewer_id))
    rows = c.fetchall()
    if not rows:
        return None

    if match_id:
        has_ref = any(int(r["id"]) == int(match_id) for r in rows)
        if not has_ref:
            return None

    def target_allows_ai_for_row(r_row):
        is_sender_asking_receiver = (int(r_row["sender_id"]) == int(viewer_id) and int(r_row["receiver_id"]) == int(target_id))
        if not is_sender_asking_receiver:
            val = r_row["sender_allow_ai"] if "sender_allow_ai" in r_row.keys() else 1
            return bool(1 if val is None else val)
        val = r_row["receiver_allow_ai"] if "receiver_allow_ai" in r_row.keys() else 1
        if not bool(1 if val is None else val):
            return False
        ai_map = _parse_class_bool_map(r_row["validated_ai_classes"] if "validated_ai_classes" in r_row.keys() else None)
        if ai_map:
            return any(ai_map.values())
        return True

    # RÈGLE : prendre en compte UNIQUEMENT le match accepté le plus récent (ou celui ciblé par match_id)
    target_row = None
    if match_id:
        for r in rows:
            if int(r["id"]) == int(match_id):
                target_row = r
                break
        if target_row is None:
            return None
    else:
        target_row = rows[0]

    if not target_allows_ai_for_row(target_row):
        return {"denied_by_ai_permission": True}

    latest_match_id = rows[0]["id"]
    chosen_match_id = int(target_row["id"])
    merged_modes = {}
    merged_private_classes = set()

    modes = _ai_parse_class_modes(target_row["validated_classes"], target_row["validated_restitution"])
    is_sender_asking_receiver = (int(target_row["sender_id"]) == int(viewer_id) and int(target_row["receiver_id"]) == int(target_id))
    if is_sender_asking_receiver:
        ai_map = _parse_class_bool_map(target_row["validated_ai_classes"] if "validated_ai_classes" in target_row.keys() else None)
        priv_map = _parse_class_bool_map(target_row["validated_private_classes"] if "validated_private_classes" in target_row.keys() else None)
    else:
        ai_map = {}
        priv_map = {}

    def _map_allows_class(bmap: dict, cl_id) -> bool:
        cl_s = str(cl_id)
        if bmap.get(cl_s, False):
            return True
        suffix = f":{cl_s}"
        return any(bool(v) for k, v in bmap.items() if str(k).endswith(suffix))

    for cl, mode in modes.items():
        if is_sender_asking_receiver and _map_allows_class(priv_map, cl):
            merged_private_classes.add(int(cl))
        if ai_map and not _map_allows_class(ai_map, cl):
            continue
        merged_modes[cl] = mode

    if not merged_modes:
        return {"denied_by_ai_permission": True}

    return {
        "match_id": chosen_match_id,
        "latest_match_id": latest_match_id,
        "total_matches_merged": 1,
        "total_matches_history": len(rows),
        "class_modes": merged_modes,
        "private_allowed_classes": sorted(merged_private_classes)
    }


def _format_answer_lines_fr(q_type: str, ans_dict: dict, q_meta=None) -> list:
    if not ans_dict:
        return ["Non renseigné"]
    if q_type == "G":
        val = ans_dict.get("G")
        if val in _AI_G_LABELS:
            return [f"{val} - {_AI_G_LABELS[val]}"]
        return [str(val)] if val is not None else ["Non renseigné"]

    lines = []
    axis_titles = {
        "V": "Au passé (Vécu)",
        "A": "Au présent (Actuel)",
        "D": "Au futur (Découverte)",
        "P": "Chez l'autre (Partage)"
    }
    enabled_axes = resolve_question_enabled_axes(q_meta) if isinstance(q_meta, dict) else ["V", "A", "D", "P"]
    for ax in enabled_axes:
        if ax in ans_dict and ans_dict[ax] is not None:
            v = ans_dict[ax]
            lbl_title = axis_titles.get(ax, ax)
            lbl_val = get_axis_label_raw(q_meta, ax, v) if isinstance(q_meta, dict) else (_AI_VA_LABELS if ax in ("V", "A") else _AI_DP_LABELS).get(v)
            val_fmt = f"{v} - {lbl_val}" if lbl_val else str(v)
            lines.append(f"{lbl_title} : {val_fmt}")
    return lines if lines else ["Non renseigné"]


def _format_answer_summary_fr(q_type: str, ans_dict: dict, q_meta=None) -> str:
    return " ; ".join(_format_answer_lines_fr(q_type, ans_dict, q_meta))


def _build_member_ai_context(c, target_id: int, class_modes: dict, viewer_id=None, private_allowed_classes=None):
    """Charge le contexte strictement autorisé sur target_id en respectant les catégories et modes de restitution."""
    c.execute("SELECT id, pseudo, role FROM profiles WHERE id = ?", (target_id,))
    prof = c.fetchone()
    if not prof:
        return None

    c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (target_id,))
    card_row = c.fetchone()
    card = dict(card_row) if card_row else {}
    age = _ai_calc_age(card.get("date_naissance"))
    ville = card.get("habite_commune") or card.get("ville") or ""
    target_sexe_num = int(card.get("sexe") or 0) if card.get("sexe") in (1, 2) else 0
    sexe_lbl = "Femme" if target_sexe_num == 2 else ("Homme" if target_sexe_num == 1 else "Non précisé")

    # Réponses '+ sur moi' (Classe 8)
    c.execute("""
        SELECT q.id, q.texte, q.sujet, q.cible, q.config_reponses,
               ias.valeur_num, ias.valeur_text
        FROM identity_answers_self ias
        JOIN questions q ON ias.question_id = q.id
        WHERE ias.profile_id = ?
        ORDER BY q.id
    """, (target_id,))
    identity_self_items = []
    for r in c.fetchall():
        cfg = {}
        if r["config_reponses"]:
            try:
                cfg = json.loads(r["config_reponses"])
            except Exception:
                pass
        unit = cfg.get("unit", "")
        val_txt = (r["valeur_text"] or "").strip()
        if not val_txt and r["valeur_num"] is not None:
            vnum = r["valeur_num"]
            v_str = str(int(vnum)) if float(vnum).is_integer() else str(vnum)
            val_txt = f"{v_str} {unit}".strip()
        if val_txt:
            identity_self_items.append({
                "id": r["id"],
                "question": r["texte"],
                "sujet": r["sujet"] or "Identité",
                "reponse": val_txt
            })

    # Réponses aux questionnaires (regroupées par question) - exclut id=0 et questions d'un autre sexe (cible)
    cible_filter_sql = " AND (q.cible = 0 OR q.cible IS NULL OR q.cible = ?)" if target_sexe_num in (1, 2) else ""
    ans_params = (target_id, target_sexe_num) if target_sexe_num in (1, 2) else (target_id,)
    c.execute(f"""
        SELECT a.question_id, a.axis, a.value, COALESCE(a.is_private, 0) as is_private,
               q.classe, q.thematique, q.sujet, q.type, q.texte, q.n_quest_lie, q.cible, q.config_reponses,
               pq.texte as parent_texte
        FROM answers a
        JOIN questions q ON a.question_id = q.id
        LEFT JOIN questions pq ON q.n_quest_lie > 0 AND q.n_quest_lie = pq.id
        WHERE a.profile_id = ? AND q.id > 0 AND q.classe != 8{cible_filter_sql}
        ORDER BY q.classe, q.thematique, q.sujet, q.id
    """, ans_params)
    grouped_answers = {}
    for r in c.fetchall():
        qid = r["question_id"]
        if qid not in grouped_answers:
            full_text = f"{r['parent_texte']} — {r['texte']}" if r["parent_texte"] else r["texte"]
            grouped_answers[qid] = {
                "id": qid,
                "classe": int(r["classe"] or 1),
                "cible": int(r["cible"] or 0),
                "thematique": r["thematique"] or "Général",
                "sujet": r["sujet"] or "Général",
                "type": r["type"] or "MULTI",
                "texte": full_text,
                "n_quest_lie": int(r["n_quest_lie"] or 0),
                "config_reponses": r["config_reponses"],
                "is_private": False,
                "axes": {}
            }
        grouped_answers[qid]["axes"][r["axis"]] = r["value"]
        if r["is_private"]:
            grouped_answers[qid]["is_private"] = True

    # Réponses éventuelles du comparateur (viewer) pour analyser l'affinité question par question
    viewer_grouped = {}
    viewer_q_types = {}
    comparator_pseudo = None
    viewer_sexe_num = 0
    if viewer_id and int(viewer_id) != int(target_id):
        c.execute("""
            SELECT p.pseudo, ic.sexe
            FROM profiles p
            LEFT JOIN identity_cards ic ON ic.profile_id = p.id
            WHERE p.id = ?
        """, (int(viewer_id),))
        v_row = c.fetchone()
        comparator_pseudo = v_row["pseudo"] if v_row else f"Profil #{viewer_id}"
        if v_row and v_row["sexe"] in (1, 2):
            viewer_sexe_num = int(v_row["sexe"])
        c.execute("""
            SELECT a.question_id, a.axis, a.value, q.type
            FROM answers a
            JOIN questions q ON a.question_id = q.id
            WHERE a.profile_id = ?
        """, (int(viewer_id),))
        for r in c.fetchall():
            viewer_grouped.setdefault(r["question_id"], {})[r["axis"]] = r["value"]
            viewer_q_types[r["question_id"]] = r["type"] or "MULTI"

    # Catalogue complet du périmètre autorisé pour détecter les questions en rapport NON répondues par target_id (filtré selon Homme/Femme)
    allowed_classes_list = sorted(class_modes.keys())
    unanswered_items = []
    if allowed_classes_list:
        placeholders = ",".join("?" for _ in allowed_classes_list)
        unans_params = list(allowed_classes_list) + ([target_sexe_num] if target_sexe_num in (1, 2) else [])
        c.execute(f"""
            SELECT q.id, q.classe, q.cible, q.thematique, q.sujet, q.type, q.texte, q.n_quest_lie, q.config_reponses,
                   pq.texte as parent_texte
            FROM questions q
            LEFT JOIN questions pq ON q.n_quest_lie > 0 AND q.n_quest_lie = pq.id
            WHERE q.id > 0 AND q.classe != 8
              AND COALESCE(q.status, 'validated') = 'validated'
              AND q.classe IN ({placeholders}){cible_filter_sql}
            ORDER BY q.classe, q.thematique, q.sujet, q.id
        """, unans_params)
        for r in c.fetchall():
            qid = r["id"]
            if qid not in grouped_answers:
                full_text = f"{r['parent_texte']} — {r['texte']}" if r["parent_texte"] else r["texte"]
                q_row_meta = {
                    "type": r["type"] or "MULTI",
                    "cible": int(r["cible"] or 0),
                    "sujet": r["sujet"] or "Général",
                    "thematique": r["thematique"] or "Général",
                    "config_reponses": r["config_reponses"],
                }
                v_ans_lines = None
                v_ans_text = None
                if qid in viewer_grouped:
                    v_ans_lines = _format_answer_lines_fr(r["type"] or "MULTI", viewer_grouped[qid], q_row_meta)
                    v_ans_text = " ; ".join(v_ans_lines)
                unanswered_items.append({
                    "id": qid,
                    "classe": int(r["classe"] or 1),
                    "cible": int(r["cible"] or 0),
                    "thematique": r["thematique"] or "Général",
                    "sujet": r["sujet"] or "Général",
                    "type": r["type"] or "MULTI",
                    "texte": full_text,
                    "short_texte": r["texte"],
                    "parent_texte": r["parent_texte"] or "",
                    "n_quest_lie": int(r["n_quest_lie"] or 0),
                    "viewer_reponse_lisible": v_ans_text,
                    "viewer_reponse_lines": v_ans_lines
                })

    # Calcul de compatibilité si un comparateur (abonné ou partenaire simulé) est fourni
    affinity_summary = None
    question_scores_map = {}
    if viewer_id and int(viewer_id) != int(target_id):
        rest_str_dict = {str(k): v for k, v in class_modes.items()}
        try:
            aff = calculate_affinity(int(viewer_id), int(target_id), allowed_classes=allowed_classes_list, mode_restitution=rest_str_dict)
            if aff and "error" not in aff:
                affinity_summary = aff
                for qd in (aff.get("questions_details") or []):
                    question_scores_map[qd["id"]] = qd.get("score")
        except Exception:
            affinity_summary = None

    # Pour pouvoir narrer aussi la réponse brute du comparateur en phrases naturelles
    detailed_viewer_axes = {}
    if viewer_id and int(viewer_id) != int(target_id):
        detailed_viewer_axes = viewer_grouped

    detailed_items = []
    percentage_classes = set()
    percentage_topics = {}
    forbidden_classes = set()

    allowed_priv_set = set()
    if private_allowed_classes == "ALL":
        allowed_priv_set = set(class_modes.keys())
    elif isinstance(private_allowed_classes, dict):
        allowed_priv_set = {int(k) for k, v in private_allowed_classes.items() if v}
    elif isinstance(private_allowed_classes, (list, tuple, set)):
        try:
            allowed_priv_set = {int(x) for x in private_allowed_classes}
        except Exception:
            allowed_priv_set = set()

    # Charger les explications complémentaires du membre analysé (respect strict de la confidentialité)
    c.execute("SELECT question_id, note FROM answer_notes WHERE profile_id = ? AND TRIM(note) != ''", (int(target_id),))
    target_notes_map = {int(r["question_id"]): r["note"] for r in c.fetchall()}

    for qid, qitem in grouped_answers.items():
        cl = qitem["classe"]
        if cl not in class_modes:
            forbidden_classes.add(cl)
            continue
        mode = class_modes[cl]
        if qitem["is_private"] and int(cl) in allowed_priv_set:
            qitem["was_private_unlocked"] = True
            qitem["is_private"] = False
        if mode == "detail":
            if qitem["is_private"]:
                qitem["reponse_lines"] = ["Privé"]
                qitem["reponse_lisible"] = "Privé"
                qitem["note"] = None
            else:
                qitem["reponse_lines"] = _format_answer_lines_fr(qitem["type"], qitem["axes"], qitem)
                qitem["reponse_lisible"] = " ; ".join(qitem["reponse_lines"])
                qitem["note"] = target_notes_map.get(int(qid)) or None
            if qid in detailed_viewer_axes:
                qitem["viewer_axes"] = detailed_viewer_axes[qid]
                qitem["viewer_reponse_lines"] = _format_answer_lines_fr(qitem["type"], detailed_viewer_axes[qid], qitem)
                qitem["viewer_reponse_lisible"] = " ; ".join(qitem["viewer_reponse_lines"])
            else:
                qitem["viewer_axes"] = None
                qitem["viewer_reponse_lines"] = None
                qitem["viewer_reponse_lisible"] = None
            qitem["compat_score"] = question_scores_map.get(qid)
            detailed_items.append(qitem)
        else:
            percentage_classes.add(cl)
            th = qitem["thematique"]
            suj = qitem["sujet"]
            percentage_topics.setdefault(th, set()).add(suj)

    blocked_classes = [cl for cl in (1, 2, 3, 4, 5, 9) if cl not in class_modes]
    blocked_catalog_items = []
    if blocked_classes:
        b_placeholders = ",".join("?" for _ in blocked_classes)
        b_params = list(blocked_classes) + ([target_sexe_num] if target_sexe_num in (1, 2) else [])
        c.execute(f"""
            SELECT q.id, q.classe, q.cible, q.thematique, q.sujet, q.type, q.texte, q.n_quest_lie,
                   pq.texte as parent_texte
            FROM questions q
            LEFT JOIN questions pq ON q.n_quest_lie > 0 AND q.n_quest_lie = pq.id
            WHERE q.id > 0 AND q.classe != 8
              AND COALESCE(q.status, 'validated') = 'validated'
              AND q.classe IN ({b_placeholders}){cible_filter_sql}
            ORDER BY q.classe, q.id
        """, b_params)
        for r in c.fetchall():
            full_text = f"{r['parent_texte']} — {r['texte']}" if r["parent_texte"] else r["texte"]
            blocked_catalog_items.append({
                "id": r["id"],
                "classe": int(r["classe"] or 1),
                "thematique": r["thematique"] or "Général",
                "sujet": r["sujet"] or "Général",
                "texte": full_text,
                "n_quest_lie": int(r["n_quest_lie"] or 0)
            })

    return {
        "profile": {
            "id": prof["id"],
            "pseudo": prof["pseudo"],
            "role": prof["role"],
            "sexe": sexe_lbl,
            "age": age,
            "ville": ville,
            "statut": card.get("statut") or "",
            "orientation_sexuelle": card.get("orientation_sexuelle") or "",
            "bio": card.get("bio") or "",
            "aime_chez_moi": card.get("aime_chez_moi") or "",
            "aime_pas_chez_moi": card.get("aime_pas_chez_moi") or ""
        },
        "comparator_pseudo": comparator_pseudo,
        "target_sexe_num": target_sexe_num,
        "viewer_sexe_num": viewer_sexe_num,
        "class_modes": class_modes,
        "identity_self": identity_self_items,
        "detailed_items": detailed_items,
        "unanswered_items": unanswered_items,
        "percentage_classes": sorted(percentage_classes),
        "percentage_topics": {k: sorted(v) for k, v in percentage_topics.items()},
        "forbidden_classes": sorted(forbidden_classes),
        "blocked_classes": blocked_classes,
        "blocked_catalog_items": blocked_catalog_items,
        "affinity_summary": affinity_summary
    }


_AI_PROVIDERS_CATALOG = {
    "affinity-local": {
        "id": "affinity-local",
        "label": "Moteur IA local Affinity (analyse sémantique)",
        "default_model": "analyse-semantique-fr",
        "models": ["analyse-semantique-fr"],
        "requires_key": False,
        "env_key": "",
        "env_model": "",
        "description": "Analyse locale intégrée sans clé API externe ni frais."
    },
    "gemini": {
        "id": "gemini",
        "label": "Google Gemini",
        "default_model": "gemini-3.5-flash-lite",
        "models": ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3-flash-preview", "gemini-2.5-flash"],
        "requires_key": True,
        "env_key": "GEMINI_API_KEY",
        "env_model": "GEMINI_MODEL",
        "description": "Modèles Gemini via API Google AI Studio (Flash-Lite économique par défaut)."
    },
    "openai": {
        "id": "openai",
        "label": "OpenAI (ChatGPT)",
        "default_model": "gpt-4o-mini",
        "models": ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"],
        "requires_key": True,
        "env_key": "OPENAI_API_KEY",
        "env_model": "OPENAI_MODEL",
        "endpoint": "https://api.openai.com/v1/chat/completions",
        "description": "Modèles GPT via l'API OpenAI."
    },
    "anthropic": {
        "id": "anthropic",
        "label": "Anthropic (Claude)",
        "default_model": "claude-3-5-haiku-latest",
        "models": ["claude-3-5-haiku-latest", "claude-3-7-sonnet-latest", "claude-sonnet-4-20250514"],
        "requires_key": True,
        "env_key": "ANTHROPIC_API_KEY",
        "env_model": "ANTHROPIC_MODEL",
        "description": "Modèles Claude via l'API Anthropic."
    },
    "mistral": {
        "id": "mistral",
        "label": "Mistral AI",
        "default_model": "mistral-small-latest",
        "models": ["mistral-small-latest", "mistral-medium-latest", "mistral-large-latest"],
        "requires_key": True,
        "env_key": "MISTRAL_API_KEY",
        "env_model": "MISTRAL_MODEL",
        "endpoint": "https://api.mistral.ai/v1/chat/completions",
        "description": "IA française performante via La Plateforme Mistral."
    },
    "groq": {
        "id": "groq",
        "label": "Groq (Llama / Mixtral)",
        "default_model": "llama-3.3-70b-versatile",
        "models": ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"],
        "requires_key": True,
        "env_key": "GROQ_API_KEY",
        "env_model": "GROQ_MODEL",
        "endpoint": "https://api.groq.com/openai/v1/chat/completions",
        "description": "Inférence très rapide sur modèles Llama / Mixtral via Groq Cloud."
    }
}

_AI_EXTERNAL_PRIORITY = ("gemini", "openai", "anthropic", "mistral", "groq")
_DEPRECATED_GEMINI_MODELS = {"gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-pro", "gemini-1.5-flash"}


def _normalize_provider_model(prov_id: str, raw_model: str) -> str:
    m = (raw_model or "").strip()
    if not m:
        return ""
    if prov_id == "gemini" and m in _DEPRECATED_GEMINI_MODELS:
        return _AI_PROVIDERS_CATALOG["gemini"]["default_model"]
    return m


def _mask_secret_value(val: str) -> str:
    s = (val or "").strip()
    if not s:
        return ""
    if len(s) <= 6:
        return "••••"
    return "••••" + s[-4:]


def _load_app_settings_map(prefix: str = "ai_") -> dict:
    """Charge les paramètres applicatifs depuis SQLite en gérant le fallback si la table n'existe pas encore."""
    conn = get_db()
    c = conn.cursor()
    res = {}
    try:
        c.execute("SELECT key, value FROM app_settings WHERE key LIKE ?", (f"{prefix}%",))
        for row in c.fetchall():
            res[row["key"]] = row["value"] or ""
    except Exception:
        pass
    finally:
        conn.close()
    return res


def _resolve_ai_runtime_config(override_provider=None, override_model=None, override_key=None) -> dict:
    """Résout le fournisseur IA actif (base persistante prioritaire si sélectionnée, sinon variables d'environnement, sinon local)."""
    db_cfg = _load_app_settings_map("ai_")
    selected_provider = (override_provider if override_provider is not None else (db_cfg.get("ai_provider") or os.environ.get("AI_PROVIDER") or "auto")).strip().lower()

    def build_provider_creds(prov_id: str):
        meta = _AI_PROVIDERS_CATALOG[prov_id]
        db_key = (db_cfg.get(f"ai_api_key_{prov_id}") or "").strip()
        env_key = os.environ.get(meta["env_key"], "").strip() if meta.get("env_key") else ""
        if override_key is not None and prov_id == selected_provider and override_key.strip():
            eff_key = override_key.strip()
            key_source = "saisie"
        elif db_key:
            eff_key = db_key
            key_source = "database"
        elif env_key:
            eff_key = env_key
            key_source = "env"
        else:
            eff_key = ""
            key_source = "none"

        db_model = _normalize_provider_model(prov_id, db_cfg.get(f"ai_model_{prov_id}") or "")
        env_model = _normalize_provider_model(prov_id, os.environ.get(meta["env_model"], "") if meta.get("env_model") else "")
        if override_model is not None and prov_id == selected_provider and override_model.strip():
            eff_model = _normalize_provider_model(prov_id, override_model)
        elif db_model:
            eff_model = db_model
        elif env_model:
            eff_model = env_model
        else:
            eff_model = meta["default_model"]
        return eff_key, eff_model, key_source

    if selected_provider == "affinity-local":
        return {
            "provider": "affinity-local",
            "model": "analyse-semantique-fr",
            "api_key": "",
            "engine_code": "affinity-local",
            "engine_label": _AI_PROVIDERS_CATALOG["affinity-local"]["label"],
            "source": "database" if db_cfg.get("ai_provider") == "affinity-local" else "default",
            "selected_provider": selected_provider
        }

    if selected_provider in _AI_EXTERNAL_PRIORITY:
        k, m, ksrc = build_provider_creds(selected_provider)
        if k:
            meta = _AI_PROVIDERS_CATALOG[selected_provider]
            return {
                "provider": selected_provider,
                "model": m,
                "api_key": k,
                "engine_code": f"{selected_provider}:{m}",
                "engine_label": f"{meta['label']} ({m})",
                "source": ksrc,
                "selected_provider": selected_provider
            }
        # Si aucune clé valide n'existe pour ce fournisseur, fallback local
        return {
            "provider": "affinity-local",
            "model": "analyse-semantique-fr",
            "api_key": "",
            "engine_code": "affinity-local",
            "engine_label": f"{_AI_PROVIDERS_CATALOG['affinity-local']['label']} (repli sans clé {selected_provider})",
            "source": "fallback",
            "selected_provider": selected_provider
        }

    # Mode 'auto' : premier fournisseur externe disposant d'une clé (DB ou Env)
    for prov_id in _AI_EXTERNAL_PRIORITY:
        k, m, ksrc = build_provider_creds(prov_id)
        if k:
            meta = _AI_PROVIDERS_CATALOG[prov_id]
            return {
                "provider": prov_id,
                "model": m,
                "api_key": k,
                "engine_code": f"{prov_id}:{m}",
                "engine_label": f"{meta['label']} ({m})",
                "source": ksrc,
                "selected_provider": "auto"
            }

    return {
        "provider": "affinity-local",
        "model": "analyse-semantique-fr",
        "api_key": "",
        "engine_code": "affinity-local",
        "engine_label": _AI_PROVIDERS_CATALOG["affinity-local"]["label"],
        "source": "default",
        "selected_provider": selected_provider or "auto"
    }


def _get_configured_ai_engine_info():
    """Retourne (engine_code, engine_label) pour l'IA actuellement active."""
    rt = _resolve_ai_runtime_config()
    return rt["engine_code"], rt["engine_label"]


def _call_external_llm_api(provider: str, model: str, api_key: str, system_prompt: str, clean_hist: list, current_user_turn: str, max_tokens: int = 700):
    """Appelle un fournisseur LLM externe via HTTPS et retourne (texte, erreur)."""
    if not api_key or provider == "affinity-local":
        return None, "Aucune clé API fournie."

    try:
        if provider == "gemini":
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{urllib.parse.quote(model)}:generateContent?key={urllib.parse.quote(api_key)}"
            gemini_contents = []
            for h in clean_hist:
                gemini_contents.append({
                    "role": "model" if h["role"] == "assistant" else "user",
                    "parts": [{"text": h["text"]}]
                })
            gemini_contents.append({"role": "user", "parts": [{"text": current_user_turn}]})
            payload = {
                "systemInstruction": {"parts": [{"text": system_prompt}]},
                "contents": gemini_contents,
                "generationConfig": {"temperature": 0.3, "maxOutputTokens": max_tokens}
            }
            req = urllib.request.Request(
                url,
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                txt = body["candidates"][0]["content"]["parts"][0]["text"].strip()
                return (txt, None) if txt else (None, "Réponse vide de Gemini.")

        if provider == "anthropic":
            ant_msgs = [{"role": h["role"], "content": h["text"]} for h in clean_hist]
            ant_msgs.append({"role": "user", "content": current_user_turn})
            payload = {
                "model": model,
                "max_tokens": max_tokens,
                "system": system_prompt,
                "messages": ant_msgs
            }
            req = urllib.request.Request(
                "https://api.anthropic.com/v1/messages",
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01"
                },
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                txt = body["content"][0]["text"].strip()
                return (txt, None) if txt else (None, "Réponse vide d'Anthropic.")

        if provider in ("openai", "mistral", "groq"):
            endpoint = _AI_PROVIDERS_CATALOG[provider]["endpoint"]
            oai_msgs = [{"role": "system", "content": system_prompt}]
            for h in clean_hist:
                oai_msgs.append({"role": h["role"], "content": h["text"]})
            oai_msgs.append({"role": "user", "content": current_user_turn})
            payload = {
                "model": model,
                "messages": oai_msgs,
                "temperature": 0.3,
                "max_tokens": max_tokens
            }
            req = urllib.request.Request(
                endpoint,
                data=json.dumps(payload).encode("utf-8"),
                headers={
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {api_key}"
                },
                method="POST"
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                txt = body["choices"][0]["message"]["content"].strip()
                return (txt, None) if txt else (None, f"Réponse vide de {provider}.")

        return None, f"Fournisseur non supporté : {provider}"
    except urllib.error.HTTPError as http_err:
        err_body = http_err.read().decode("utf-8", errors="replace")[:260]
        return None, f"HTTP {http_err.code} : {err_body}"
    except Exception as exc:
        return None, str(exc)


def _answer_ai_via_external_llm(question: str, ctx: dict, history=None, local_res=None):
    """Utilise le LLM externe configuré (base admin ou variables d'environnement)."""
    rt = _resolve_ai_runtime_config()
    if rt["provider"] == "affinity-local" or not rt["api_key"]:
        return None

    p = ctx["profile"]
    asker_pseudo = ctx.get("comparator_pseudo") or ""
    lines = []
    if asker_pseudo:
        lines.append(f"DEMANDEUR (celui/celle qui pose la question) : {asker_pseudo}")
    lines.extend([
        f"MEMBRE ANALYSÉ (cible de la question) : {p['pseudo']} ({p['sexe']}, {p['age']} ans)" if p.get("age") else f"MEMBRE ANALYSÉ (cible de la question) : {p['pseudo']} ({p['sexe']})",
        f"Ville : {p['ville'] or 'Non précisée'} | Statut : {p['statut'] or 'Non précisé'}",
        f"Orientation sexuelle : {p.get('orientation_sexuelle') or 'Non précisée'}",
        f"Présentation : {p['bio'] or 'Non renseignée'}",
        f"Ce qu'il/elle aime chez soi : {p['aime_chez_moi'] or 'Non renseigné'}",
        f"Ce qu'il/elle n'aime pas chez soi : {p['aime_pas_chez_moi'] or 'Non renseigné'}",
    ])
    if ctx["identity_self"]:
        lines.append("\nCritères personnels (+ sur moi) :")
        for it in ctx["identity_self"]:
            lines.append(f"- {it['question']} : {it['reponse']}")

    aff = ctx.get("affinity_summary")
    if aff:
        lines.append(f"\nCompatibilité entre {asker_pseudo or 'le demandeur'} et {p['pseudo']} : score global {aff.get('score_global', 0)}% ({aff.get('questions_evaluees', 0)} questions communes).")
        if aff.get("thematiques"):
            th_str = ", ".join(f"{k}: {v}%" for k, v in aff["thematiques"].items())
            lines.append(f"Scores par thématique : {th_str}")
        if aff.get("points_de_fusion"):
            pf_str = " | ".join(f"{x['texte']} ({x['score']}%)" for x in aff["points_de_fusion"][:5])
            lines.append(f"Points de fusion : {pf_str}")
        if aff.get("zones_de_vigilance"):
            zv_str = " | ".join(f"{x['texte']} ({x['score']}%)" for x in aff["zones_de_vigilance"][:5])
            lines.append(f"Zones de vigilance : {zv_str}")

    # Prioriser les questions pertinentes par rapport à la question posée
    q_tokens = set(_ai_tokenize(question))
    priority_ids = set()
    if isinstance(local_res, dict):
        for x in (local_res.get("detail_answered") or []):
            if isinstance(x, dict) and x.get("id") is not None:
                priority_ids.add(x.get("id"))

    def _item_relevance(item):
        score = 0
        if item.get("id") in priority_ids:
            score += 100
        if q_tokens:
            blob = f"{item.get('texte', '')} {item.get('thematique', '')} {item.get('sujet', '')}"
            t_set = set(_ai_tokenize(blob))
            score += len(q_tokens & t_set) * 10
        return -score

    if ctx["detailed_items"]:
        ranked_detailed = sorted(ctx["detailed_items"], key=_item_relevance)
        lines.append(f"\nRéponses détaillées autorisées de {p['pseudo']} aux questions (triées par pertinence) :")
        for q in ranked_detailed[:220]:
            ans_str = "Privé (réponse masquée par le membre)" if q.get("is_private") else q["reponse_lisible"]
            note_suffix = f" | Explication du membre : {q['note']}" if (not q.get("is_private") and q.get("note")) else ""
            lines.append(f"- [C{q['classe']} | {q['thematique']} / {q['sujet']}] {q['texte']} -> {ans_str}{note_suffix}")

    # Signaler explicitement les questions proches NON encore répondues par le membre analysé
    unans_source = (local_res.get("detail_unanswered") if isinstance(local_res, dict) else None) or []
    if not unans_source and ctx.get("unanswered_items") and q_tokens:
        for u in ctx["unanswered_items"]:
            t_set = set(_ai_tokenize(f"{u.get('texte', '')} {u.get('thematique', '')} {u.get('sujet', '')}"))
            if q_tokens & t_set:
                unans_source.append(u)
    if unans_source:
        lines.append(f"\nQuestions pertinentes NON encore répondues par {p['pseudo']} :")
        for u in unans_source[:15]:
            lines.append(f"- [C{u.get('classe', '?')} | {u.get('thematique', '')} / {u.get('sujet', '')}] {u.get('texte', '')}")

    if ctx["percentage_classes"]:
        cls_str = ", ".join(f"Catégorie {c}" for c in ctx["percentage_classes"])
        lines.append(f"\nClasses autorisées uniquement en mode pourcentage (ne pas divulguer de réponses unitaires) : {cls_str}.")

    allowed_cls_names = ", ".join(_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in sorted(ctx.get("class_modes", {}).keys()))
    blocked_cls_names = ", ".join(_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in (ctx.get("blocked_classes") or []))
    lines.append(f"\nPérimètre de catégories autorisées pour l'IA : {allowed_cls_names or 'Aucune'}.")
    if blocked_cls_names:
        lines.append(f"Catégories SANS accès autorisé sur ce match : {blocked_cls_names}.")

    sexe_raw = (p.get("sexe") or "").strip().lower()
    is_female = sexe_raw.startswith("f") or "femme" in sexe_raw
    is_male = sexe_raw.startswith("h") or "homme" in sexe_raw
    target_pronoun = "elle" if is_female else ("il" if is_male else "il/elle")
    target_gender_label = "une femme" if is_female else ("un homme" if is_male else "ce membre")

    target_role_hint = (
        f"IMPORTANT — Sens et pronoms : le demandeur t'interroge à propos du profil analysé ({target_gender_label}). "
        f"NE CITE JAMAIS de noms ni de pseudos dans ta réponse (ni celui du demandeur, ni celui du profil analysé). "
        f"Utilise EXCLUSIVEMENT le pronom « {target_pronoun} » (et ses formes accordées) pour parler de la personne analysée. "
        f"Si le demandeur emploie un pronom incompatible avec le genre du profil analysé (ex. « elle » pour un homme ou « il » pour une femme), "
        f"indique-le brièvement sans citer de pseudo (ex. « Ce profil correspond à {target_gender_label}. »), puis réponds directement avec « {target_pronoun} ». "
    )

    system_prompt = (
        "Tu es l'assistant factuel de la plateforme Affinity. "
        "Réponds exclusivement en français, de manière DIRECTE, concise et neutre (droit au but, sans enrobage). "
        "INTERDICTIONS STRICTES :\n"
        "- Ne fais AUCUN commentaire personnel, compliment, flatterie ou phrase d'introduction/conclusion "
        "(jamais de « C'est une excellente question », « Belle attention », « Ce qui laisse présager… », « Tu sauras vite… », « N'hésite pas… »).\n"
        "- Ne cite JAMAIS les noms ou les pseudos des membres.\n"
        "- N'affiche pas de listes techniques, de pourcentages chiffrés, de scores de compatibilité ni d'intitulés bruts de questions du questionnaire.\n"
        + target_role_hint +
        "Appuie-toi UNIQUEMENT sur les données autorisées fournies ci-dessous. "
        "Si une question précise sur le sujet demandé figure dans les « Questions pertinentes NON encore répondues », "
        f"dis-le simplement (ex. « {target_pronoun.capitalize()} n'a pas encore répondu précisément sur ce point, mais… ») puis résume ses goûts généraux liés. "
        "Si la question porte sur un sujet appartenant à une catégorie SANS accès autorisé (ex: sexualité/fantasmes en Catégorie 4/5/9 alors que seules les catégories 1/2 sont autorisées), "
        "indique-le simplement sans inventer ni rapprocher sur un faux-ami. "
        "Tiens compte de l'historique de l'échange s'il y en a un pour répondre directement aux relances."
    )

    clean_hist = []
    if isinstance(history, list):
        for h in history[-8:]:
            if isinstance(h, dict) and h.get("text"):
                role_val = "assistant" if h.get("role") == "assistant" else "user"
                clean_hist.append({"role": role_val, "text": str(h["text"]).strip()})

    context_block = "DONNÉES AUTORISÉES :\n" + "\n".join(lines)
    current_user_turn = context_block + f"\n\nQUESTION POSÉE :\n{question}"

    txt, _ = _call_external_llm_api(
        rt["provider"],
        rt["model"],
        rt["api_key"],
        system_prompt,
        clean_hist,
        current_user_turn,
        max_tokens=700
    )
    if txt:
        return txt, rt["engine_code"], rt["engine_label"]
    return None


def _ai_format_compat_comment(score) -> str:
    if score is None:
        return "sans élément de comparaison directe pour l'instant"
    if score >= 85:
        return f"une très forte affinité ({score} %)"
    if score >= 65:
        return f"une bonne compatibilité ({score} %)"
    if score >= 45:
        return f"une compatibilité modérée ({score} %)"
    return f"une divergence notable ({score} %, point de vigilance)"


def _ai_gender_forms(sexe_val) -> dict:
    is_f = (sexe_val in (2, "2", "Femme", "F"))
    is_m = (sexe_val in (1, "1", "Homme", "M"))
    if is_f:
        return {"pronom": "elle", "pret": "prête", "le_la": "la", "lui_elle": "elle", "base": "basée", "e": "e"}
    if is_m:
        return {"pronom": "il", "pret": "prêt", "le_la": "le", "lui_elle": "lui", "base": "basé", "e": ""}
    return {"pronom": "il/elle", "pret": "prêt(e)", "le_la": "le/la", "lui_elle": "lui/elle", "base": "basé(e)", "e": "(e)"}


def _human_join_list(items: list) -> str:
    """Joint une liste de libellés en français naturel ('A, B et C')."""
    clean = [str(x).strip() for x in items if str(x).strip()]
    if not clean:
        return ""
    if len(clean) == 1:
        return clean[0]
    if len(clean) == 2:
        return f"{clean[0]} et {clean[1]}"
    return ", ".join(clean[:-1]) + f" et {clean[-1]}"


def _clean_human_subject(raw_label: str) -> str:
    """Raccourcit les libellés 'Parent — Enfant' pour une lecture humaine naturelle."""
    s = (raw_label or "").strip()
    if " — " in s:
        left, right = s.split(" — ", 1)
        if right.strip():
            s = right.strip()
    # Mettre en minuscule l'initiale sauf sigles
    if len(s) > 1 and s[0].isupper() and not s[:2].isupper():
        s = s[0].lower() + s[1:]
    return s


def _narrate_question_stance(pseudo: str, q_type: str, axes: dict, subject_label: str, is_second_person_intro: bool = False, sexe_val=None) -> str:
    """Transforme les réponses brutes (G ou V/A/D/P) d'un membre en phrase humaine, douce et empathique."""
    subj_low = _clean_human_subject(subject_label)
    g = _ai_gender_forms(sexe_val)
    nom = f"**{pseudo}**" if not is_second_person_intro else g["pronom"]

    if q_type == "G":
        g_val = axes.get("G")
        if is_second_person_intro:
            return {
                4: f"De son côté, {pseudo} adore tout particulièrement {subj_low}.",
                1: f"De son côté, {pseudo} apprécie beaucoup {subj_low}.",
                3: f"De son côté, {pseudo} reste assez neutre vis-à-vis de {subj_low}.",
                2: f"De son côté, {pseudo} n'est pas vraiment attiré{g['e']} par {subj_low}.",
                5: f"De son côté, {pseudo} n'aime vraiment pas {subj_low}.",
                6: f"De son côté, {pseudo} est allergique à {subj_low}.",
                7: f"De son côté, {pseudo} ne connaît pas encore {subj_low}."
            }.get(g_val, f"De son côté, {pseudo} a exprimé son ressenti sur {subj_low}.")
        return {
            4: f"{nom} a un véritable coup de cœur pour {subj_low}.",
            1: f"{nom} apprécie volontiers {subj_low}.",
            3: f"{nom} n'a pas vraiment de préférence marquée sur {subj_low}.",
            2: f"{nom} n'accroche pas tellement avec {subj_low}.",
            5: f"{nom} préfère clairement éviter {subj_low}.",
            6: f"Petite attention importante : {nom} a indiqué être allergique à {subj_low}.",
            7: f"{nom} n'a pas encore eu l'occasion de découvrir {subj_low}."
        }.get(g_val, f"{nom} s'est exprimé{g['e']} au sujet de {subj_low}.")

    v, a, d, p_val = axes.get("V"), axes.get("A"), axes.get("D"), axes.get("P")

    # Cas particuliers de traits de caractère (rancune, jalousie, possessivité, indépendance, émotions)
    trait_words = ("rancune", "jalousie", "possessivit", "indépendance", "émotion")
    if any(tw in subj_low for tw in trait_words):
        if "rancune" in subj_low or "jalousie" in subj_low or "possessivit" in subj_low:
            if a in (9, 1):
                return f"{nom} est d'un naturel plutôt serein et apaisé (peu porté{g['e']} sur {subj_low}), ce qui rend les échanges relationnels plus légers."
            if a == 2:
                return f"{nom} garde une sensibilité mesurée du côté de {subj_low}, sans que cela devienne envahissant."
            return f"{nom} reconnaît être assez sensible sur {subj_low} — un trait à accueillir avec écoute et franchise."
        if "indépendance" in subj_low:
            if a in (4, 5):
                return f"{nom} a besoin de préserver de vrais espaces de liberté et de calme pour se sentir pleinement épanoui{g['e']}."
            if a in (2, 3):
                return f"{nom} apprécie un bel équilibre entre les moments partagés à deux et son jardin personnel d'indépendance."
            return f"{nom} aime beaucoup la proximité et le partage fusionnel au quotidien."
        if "émotion" in subj_low:
            if a in (4, 5) or d in (4, 5):
                return f"{nom} exprime ses émotions avec authenticité et chaleur, et apprécie une relation vraie."
            return f"{nom} exprime ses ressentis avec pudeur et douceur."

    # Formulation chaleureuse selon l'équilibre Actuel / Envie / Partage
    if a == 9 and d in (1, 9) and p_val == 9:
        return f"Tout ce qui touche à {subj_low} ne lui correspond pas du tout : {g['pronom']} préfère clairement garder ses distances avec cela."

    if a in (4, 5) and (d in (4, 5) or p_val in (4, 5)):
        return f"{subj_low.capitalize()} occupe une belle place dans la vie de {nom}, avec une vraie envie de le vivre et de le partager à deux."

    if a in (2, 3) and d in (3, 4, 5):
        if p_val in (4, 5):
            return f"{nom} aime assez naturellement {subj_low} et se réjouit de pouvoir partager cela à deux."
        return f"{nom} garde volontiers de la place pour {subj_low} dans son quotidien, tout en restant souple et ouvert{g['e']}."

    if a == 1 and d in (2, 3, 4):
        return f"Même si {subj_low} occupe peu de place dans son quotidien actuel, {nom} reste tout à fait ouvert{g['e']} pour découvrir ou faire plaisir à l'autre."

    if d in (1, 9) or p_val == 9:
        return f"Sur {subj_low}, {nom} reste plus réservé{g['e']} et préfère éviter que cela prenne de la place dans sa relation."

    if a == 9:
        return f"{nom} ne pratique pas {subj_low} aujourd'hui" + (
            ", mais ne ferme pas la porte pour faire plaisir." if d in (2, 3, 4) else " et préfère s'en passer."
        )

    return f"Sur {subj_low}, {nom} adopte une attitude mesurée et équilibrée."


def _narrate_affinity_pair(pseudo: str, comparator_pseudo: str, q_item: dict, comparator_axes: dict, target_sexe=None, comparator_sexe=None) -> str:
    """Produit une phrase humaine et empathique sans jargon ni pourcentages bruts."""
    score = q_item.get("compat_score")
    tg = _ai_gender_forms(target_sexe)
    if q_item.get("is_private"):
        return f"La réponse de **{pseudo}** à cette question est marquée comme **Privée** (accès non autorisé)."

    target_sent = _narrate_question_stance(pseudo, q_item["type"], q_item["axes"], q_item["texte"], is_second_person_intro=False, sexe_val=target_sexe)

    if comparator_axes and score is not None:
        if score >= 80:
            return f"{target_sent} C'est d'ailleurs un joli terrain de complicité naturelle avec **{comparator_pseudo}**, qui partage le même élan."
        if score >= 60:
            return f"{target_sent} Avec **{comparator_pseudo}**, vos façons de voir les choses s'accordent plutôt bien sur ce point."
        if score >= 45:
            return f"{target_sent} Avec **{comparator_pseudo}**, vos rythmes diffèrent légèrement ici, mais cela reste facile à apprivoiser avec écoute et bienveillance."
        return f"{target_sent} Avec **{comparator_pseudo}**, vos attentes semblent un peu différentes sur ce sujet — une belle occasion d'en parler simplement pour respecter la sensibilité de chacun."
    return target_sent


def _build_ai_suggestions(ctx: dict):
    p = ctx["profile"]
    pseudo = p["pseudo"]
    has_comp = bool(ctx.get("affinity_summary"))
    try:
        conn = get_db()
        c = conn.cursor()
        c.execute("""
            SELECT template, requires_comparison
            FROM ai_suggested_questions
            WHERE is_active = 1
            ORDER BY sort_order ASC, id ASC
        """)
        rows = c.fetchall()
        conn.close()
        suggestions = []
        for r in rows:
            if int(r["requires_comparison"] or 0) == 1 and not has_comp:
                continue
            txt = str(r["template"] or "").replace("{membre}", pseudo).replace("{pseudo}", pseudo).strip()
            if txt:
                suggestions.append(txt)
        if suggestions:
            return suggestions
    except Exception:
        pass

    suggestions = []
    if has_comp:
        suggestions.append(f"Quels sont nos points forts et zones de vigilance avec {pseudo} ?")
    suggestions.append(f"Résume le profil et la personnalité de {pseudo}.")
    topics = list(dict.fromkeys(q["thematique"] for q in ctx["detailed_items"] if q.get("thematique")))
    if "Gouts" in topics or "Goûts" in topics:
        suggestions.append(f"Qu'est-ce que {pseudo} adore ou n'aime pas dans ses goûts ?")
    suggestions.append("Quels sont ses traits personnels (+ sur moi) et son mode de vie ?")
    return suggestions


def _score_question_candidates(items, raw_tokens, expanded_tokens, related_tokens, text_fn, phrase_bonuses=None, exclude_if_sexual=False):
    """Sépare correspondances directes (expressions, mots-clés, synonymes) et connexes (domaines liés)."""
    direct_hits = []
    related_hits = []
    ph_list = phrase_bonuses or []
    for item in items:
        text_full = text_fn(item)
        item_tokens = set(_ai_tokenize(text_full, keep_stopwords=False))
        item_norm = _ai_strip_accents(text_full).lower()

        if exclude_if_sexual and any(w in item_norm for w in ("roman", "romans", "livre", "lecture", "cinema", "film", "politique", "croyance", "religieuse")):
            continue

        d_score = 0.0
        for ph in ph_list:
            if re.search(r"\b" + re.escape(ph) + r"\b", item_norm):
                d_score += 10.0

        for t in raw_tokens:
            if t in item_tokens:
                d_score += 5.0
            elif len(t) >= 5 and re.search(r"\b" + re.escape(t), item_norm):
                d_score += 3.0
        for t in expanded_tokens:
            if t not in raw_tokens and t in item_tokens:
                d_score += 2.0

        if d_score > 0:
            # Priorité aux questions principales (n_quest_lie == 0) à score comparable
            is_main_bonus = 2.5 if not item.get("n_quest_lie") else 0.0
            direct_hits.append((d_score + is_main_bonus, item))
        elif related_tokens:
            r_score = sum(1.5 for t in related_tokens if t in item_tokens)
            if r_score > 0:
                is_main_bonus = 1.0 if not item.get("n_quest_lie") else 0.0
                related_hits.append((r_score + is_main_bonus, item))

    direct_hits.sort(key=lambda x: (-x[0], x[1].get("classe", 1), x[1].get("id", 0)))
    related_hits.sort(key=lambda x: (-x[0], x[1].get("classe", 1), x[1].get("id", 0)))
    return direct_hits, related_hits


def _answer_ai_locally(question: str, ctx: dict, history=None):
    """Moteur analytique sémantique local en français analysant réponses, classes refusées, suivi d'échange et questions non répondues."""
    p = ctx["profile"]
    pseudo = p["pseudo"]
    # Retirer le pseudo (et ses composantes) de la question pour éviter que des mots comme "SportNature" ou "Gastronome" biaisent les mots-clés
    q_for_tokens = question
    for chunk in re.split(r"[\s_\[\]]+", pseudo):
        if len(chunk) >= 3 and chunk.lower() not in ("les", "des", "une", "mon", "ton", "son"):
            q_for_tokens = re.sub(r"\b" + re.escape(chunk) + r"\b", " ", q_for_tokens, flags=re.IGNORECASE)
    q_norm = _ai_strip_accents(q_for_tokens).lower()
    all_tokens_set = set(_ai_tokenize(q_for_tokens, keep_stopwords=True))
    raw_tokens_all = _ai_tokenize(q_for_tokens, keep_stopwords=False)

    # Support d'échange conversationnel : détection des remarques / relances et héritage de contexte si suivi court
    had_feedback_remark = _ai_has_token_or_phrase(all_tokens_set, q_norm, [
        "tu ne me reponds pas", "ne reponds pas", "pas repondu", "hors sujet",
        "tu reponds a cote", "a cote de la plaque", "pas compris"
    ])
    is_followup_scope_q = _ai_has_token_or_phrase(all_tokens_set, q_norm, [
        "quelles classes", "quelle classe", "quel perimetre", "comment debloquer",
        "comment autoriser", "qu est ce qui est autorise", "pourquoi bloque", "pourquoi pas autorise"
    ])
    is_short_followup = (len(raw_tokens_all) <= 2 or _ai_has_token_or_phrase(all_tokens_set, q_norm, [
        "pourquoi", "et sinon", "c est a dire", "et pour moi", "developpe", "precise", "et le reste", "continue"
    ])) and isinstance(history, list) and len(history) > 0 and not is_followup_scope_q

    if is_short_followup:
        prev_user_texts = [str(h.get("text", "")).strip() for h in history if isinstance(h, dict) and h.get("role") == "user" and h.get("text")]
        if prev_user_texts:
            q_for_tokens = f"{prev_user_texts[-1]} {q_for_tokens}".strip()
            q_norm = _ai_strip_accents(q_for_tokens).lower()
            all_tokens_set = set(_ai_tokenize(q_for_tokens, keep_stopwords=True))
            raw_tokens_all = _ai_tokenize(q_for_tokens, keep_stopwords=False)

    is_sexual_q, phrase_bonuses = _ai_extract_phrases_and_intent(q_norm)
    if is_sexual_q:
        # Neutraliser "amour" isolé issu de "faire l'amour" pour ne pas matcher "romans d'amour"
        raw_tokens_all = [t for t in raw_tokens_all if t != "amour"]
        for extra in ("sexualite", "rapports"):
            if extra not in raw_tokens_all:
                raw_tokens_all.append(extra)
        if "trois" in all_tokens_set or "triolisme" in all_tokens_set:
            for extra in ("trois", "triolisme"):
                if extra not in raw_tokens_all:
                    raw_tokens_all.append(extra)

    is_compat_q = _ai_has_token_or_phrase(all_tokens_set, q_norm, [
        "compatibilite", "compatible", "match", "affinite", "affinites",
        "point commun", "points communs", "point fort", "points forts",
        "fusion", "vigilance", "divergence", "divergences", "difference", "differences"
    ])
    is_summary_q = _ai_has_token_or_phrase(all_tokens_set, q_norm, [
        "resume", "resumer", "portrait", "qui est", "presentation",
        "personnalite", "profil", "decris", "decrire"
    ])
    is_taste_extreme_q = _ai_has_token_or_phrase(all_tokens_set, q_norm, [
        "adore", "passion", "passions", "deteste", "allergie", "allergies",
        "allergique", "n aime pas", "gouts", "gout"
    ])
    is_identity_q = _ai_has_token_or_phrase(all_tokens_set, q_norm, [
        "age", "ans", "naissance", "ville", "habite", "habiter", "taille",
        "poids", "cheveux", "yeux", "origine", "origines", "physique",
        "statut", "celibataire", "qualite", "qualites", "defaut", "defauts"
    ])

    # Filtrer les mots purement métalinguistiques si la question demande un portrait ou la compatibilité globale
    meta_intent_words = {
        "points", "point", "forts", "fort", "zones", "zone", "vigilance", "compatibilite",
        "compatible", "affinite", "affinites", "communs", "commun", "difference", "differences",
        "resume", "resumer", "portrait", "presentation", "personnalite", "profil", "decris", "decrire"
    }
    raw_tokens = [t for t in raw_tokens_all if t not in meta_intent_words] if (is_compat_q or is_summary_q) else raw_tokens_all
    expanded_tokens = _ai_expand_tokens(raw_tokens)
    related_tokens = _ai_expand_related_domains(raw_tokens)

    detailed = ctx["detailed_items"]
    unanswered = ctx.get("unanswered_items") or []
    blocked_catalog = ctx.get("blocked_catalog_items") or []
    blocked_classes = ctx.get("blocked_classes") or []
    id_self = ctx["identity_self"]
    aff = ctx.get("affinity_summary")
    comparator_pseudo = (aff.get("profile1", {}).get("pseudo") if aff else None) or "Votre profil"
    comparator_sexe = (aff.get("profile1", {}).get("identite", {}).get("sexe") if aff else None)
    target_sexe = p.get("sexe")
    tg = _ai_gender_forms(target_sexe)
    refs = []
    unanswered_refs = []

    # 0. Question directe sur les catégories autorisées / bloquées
    if is_followup_scope_q:
        allowed_labels = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in sorted(ctx.get("class_modes", {}).keys())]
        blocked_labels = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in blocked_classes]
        parts = []
        if allowed_labels:
            parts.append(f"Sur votre accord actuel avec **{pseudo}**, je peux consulter les catégories suivantes : **{_human_join_list(allowed_labels)}**.")
        else:
            parts.append(f"Aucune catégorie n'est actuellement ouverte à l'assistant IA sur cet échange avec **{pseudo}**.")
        if blocked_labels:
            parts.append(f"En revanche, l'accès aux questions IA n'est **pas autorisé** pour : **{_human_join_list(blocked_labels)}**.")
        return {
            "answer": "\n\n".join(parts),
            "refs": [],
            "unanswered_refs": [],
            "detail_answered": [],
            "detail_unanswered": [],
            "detail_unanswered_total": 0,
            "blocked_classes_hit": []
        }

    # 1. Recherche dans les questions répondues (directes puis connexes), non répondues, identité ET catalogue des classes non autorisées
    direct_q, related_q = _score_question_candidates(
        detailed, raw_tokens, expanded_tokens, related_tokens,
        lambda it: f"{it['thematique']} {it['sujet']} {it['texte']}",
        phrase_bonuses=phrase_bonuses,
        exclude_if_sexual=is_sexual_q
    )
    direct_unans, related_unans = _score_question_candidates(
        unanswered, raw_tokens, expanded_tokens, related_tokens,
        lambda it: f"{it['thematique']} {it['sujet']} {it['texte']}",
        phrase_bonuses=phrase_bonuses,
        exclude_if_sexual=is_sexual_q
    )
    direct_blocked, related_blocked = _score_question_candidates(
        blocked_catalog, raw_tokens, expanded_tokens, related_tokens,
        lambda it: f"{it['thematique']} {it['sujet']} {it['texte']}",
        phrase_bonuses=phrase_bonuses,
        exclude_if_sexual=False
    ) if blocked_catalog else ([], [])
    scored_id_direct, _ = _score_question_candidates(
        id_self, raw_tokens, expanded_tokens, set(),
        lambda it: f"{it['sujet']} {it['question']} {it['reponse']}"
    )

    # 1bis. Détection prioritaire : la question porte sur une ou plusieurs catégories SANS accès autorisé
    best_allowed_score = max(
        direct_q[0][0] if direct_q else 0.0,
        direct_unans[0][0] if direct_unans else 0.0
    )
    best_blocked_score = direct_blocked[0][0] if direct_blocked else 0.0

    blocked_hit_classes = []
    if direct_blocked and (best_blocked_score > best_allowed_score or (is_sexual_q and best_allowed_score < 8.0)):
        # Retenir les catégories des correspondances bloquées les plus pertinentes
        top_score = best_blocked_score
        for sc_b, b_item in direct_blocked:
            if sc_b >= max(4.0, top_score * 0.65):
                if b_item["classe"] not in blocked_hit_classes:
                    blocked_hit_classes.append(b_item["classe"])
    elif is_sexual_q and blocked_classes and best_allowed_score < 8.0:
        for pref_cl in (5, 9, 4, 3):
            if pref_cl in blocked_classes:
                blocked_hit_classes.append(pref_cl)

    if blocked_hit_classes:
        blocked_cls_names = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in sorted(set(blocked_hit_classes))]
        allowed_cls_names = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in sorted(ctx.get("class_modes", {}).keys())]
        ack_prefix = "Vous avez raison de le signaler — je vous réponds franchement :\n\n" if had_feedback_remark else ""
        msg_lines = [
            f"{ack_prefix}🔒 **Accès non autorisé sur ce sujet** : votre question concerne des thèmes relevant de **{_human_join_list(blocked_cls_names)}**.",
            f"Or, sur ce match avec **{pseudo}**, l'accès aux questions IA pour ces classes n'a **pas été autorisé** (catégories autorisées actuellement : **{_human_join_list(allowed_cls_names) if allowed_cls_names else 'aucune'}**).",
            f"Par respect pour l'accord établi, je ne peux donc ni consulter ni analyser les réponses de **{pseudo}** dans ce domaine."
        ]
        return {
            "answer": "\n\n".join(msg_lines),
            "refs": [],
            "unanswered_refs": [],
            "detail_answered": [],
            "detail_unanswered": [],
            "detail_unanswered_total": 0,
            "blocked_classes_hit": sorted(set(blocked_hit_classes))
        }

    # Questions non répondues à signaler (priorité aux correspondances directes)
    unans_to_report = direct_unans if direct_unans else ([] if (is_compat_q or is_summary_q or is_identity_q) else related_unans)
    for _, uq in unans_to_report[:8]:
        unanswered_refs.append({
            "id": uq["id"],
            "classe": uq["classe"],
            "thematique": uq["thematique"],
            "sujet": uq["sujet"],
            "texte": uq["texte"],
            "is_child": bool(uq.get("n_quest_lie"))
        })

    def _append_unanswered_notice(paragraphs_list):
        if not unans_to_report:
            return
        if not paragraphs_list:
            paragraphs_list.append(
                f"**{pseudo}** n'a pas encore répondu aux questions en rapport avec votre demande."
            )

    def _narrate_taste_bundle(g_items_list):
        """Regroupe chaleureusement les goûts sans aligner les questions une à une."""
        adored = [_clean_human_subject(q["texte"]) for q in g_items_list if not q.get("is_private") and q["axes"].get("G") == 4]
        liked = [_clean_human_subject(q["texte"]) for q in g_items_list if not q.get("is_private") and q["axes"].get("G") == 1]
        neutral = [_clean_human_subject(q["texte"]) for q in g_items_list if not q.get("is_private") and q["axes"].get("G") == 3]
        disliked = [_clean_human_subject(q["texte"]) for q in g_items_list if not q.get("is_private") and q["axes"].get("G") in (2, 5)]
        allergic = [_clean_human_subject(q["texte"]) for q in g_items_list if not q.get("is_private") and q["axes"].get("G") == 6]
        priv_cnt = sum(1 for q in g_items_list if q.get("is_private"))

        chunks = []
        if adored and liked:
            chunks.append(
                f"**{pseudo}** se régale particulièrement avec {_human_join_list(adored[:4])}, et apprécie aussi beaucoup {_human_join_list(liked[:4])}."
            )
        elif adored:
            chunks.append(f"**{pseudo}** a un vrai coup de cœur pour {_human_join_list(adored[:5])}.")
        elif liked:
            chunks.append(f"**{pseudo}** apprécie volontiers {_human_join_list(liked[:5])}.")

        if disliked:
            if chunks:
                chunks.append(f"En revanche, {tg['pronom']} préfère clairement éviter {_human_join_list(disliked[:4])}.")
            else:
                chunks.append(f"**{pseudo}** préfère éviter {_human_join_list(disliked[:4])}.")
        elif neutral and not (adored or liked):
            subj_prefix = tg['pronom'].capitalize() if chunks else f"**{pseudo}**"
            chunks.append(f"{subj_prefix} reste assez neutre concernant {_human_join_list(neutral[:4])}.")

        if allergic:
            chunks.append(f"Petite attention importante : {tg['pronom']} a signalé une allergie à {_human_join_list(allergic[:4])}.")
        if priv_cnt > 0 and not chunks:
            chunks.append(f"Sur ce sujet, **{pseudo}** préfère garder ses choix personnels privés pour le moment.")

        # Synthèse relationnelle humaine si comparaison active
        if aff and any(q.get("compat_score") is not None for q in g_items_list):
            scores = [q["compat_score"] for q in g_items_list if q.get("compat_score") is not None]
            avg_sc = sum(scores) / len(scores)
            shared_loves = [
                _clean_human_subject(q["texte"]) for q in g_items_list
                if not q.get("is_private") and q["axes"].get("G") in (1, 4)
                and q.get("viewer_axes") and q["viewer_axes"].get("G") in (1, 4)
            ]
            if avg_sc >= 78:
                if shared_loves:
                    chunks.append(
                        f"Avec **{comparator_pseudo}**, vous êtes sur la même longueur d'onde : vous partagez le même plaisir autour de {_human_join_list(shared_loves[:3])}, de quoi passer de très beaux moments ensemble."
                    )
                else:
                    chunks.append(f"Avec **{comparator_pseudo}**, vos goûts se rejoignent très joliment sur ce terrain.")
            elif avg_sc >= 55:
                if shared_loves:
                    chunks.append(
                        f"Avec **{comparator_pseudo}**, vous avez de beaux points de convergence (comme {_human_join_list(shared_loves[:2])}), même si chacun garde ses petites préférences personnelles."
                    )
                else:
                    chunks.append(f"Avec **{comparator_pseudo}**, l'équilibre reste tout à fait agréable malgré quelques petites différences d'envies.")
            else:
                chunks.append(
                    f"Avec **{comparator_pseudo}**, vos sensibilités diffèrent un peu sur ce plan — rien d'incompatible, cela fera même de belles découvertes à partager à deux."
                )

        return " ".join(chunks) if chunks else ""

    def _narrate_multi_bundle(m_items_list):
        """Regroupe les réponses comportementales/pratiques similaires en phrases fluides sans répétition."""
        if len(m_items_list) <= 1:
            return [_narrate_affinity_pair(pseudo, comparator_pseudo, q, q.get("viewer_axes"), target_sexe=target_sexe, comparator_sexe=comparator_sexe) for q in m_items_list]

        # Grouper par grande tendance (passionné/actif vs modéré/ouvert vs réservé/évité) sans répéter le modèle de phrase
        high_pos, mid_open, avoided = [], [], []
        for q in m_items_list:
            if q.get("is_private"):
                continue
            a_v = q["axes"].get("A")
            d_v = q["axes"].get("D")
            p_v = q["axes"].get("P")
            lbl = _clean_human_subject(q["texte"])
            if any(tw in lbl for tw in ("rancune", "jalousie", "possessivit", "indépendance", "émotion")):
                return [_narrate_affinity_pair(pseudo, comparator_pseudo, x, x.get("viewer_axes"), target_sexe=target_sexe, comparator_sexe=comparator_sexe) for x in m_items_list[:2]]
            if a_v in (4, 5) or (a_v == 3 and d_v in (4, 5)):
                high_pos.append(q)
            elif d_v in (1, 9) or p_v == 9 or a_v == 9:
                avoided.append(q)
            else:
                mid_open.append(q)

        out_paras = []
        if high_pos:
            lbls = list(dict.fromkeys(_clean_human_subject(x["texte"]) for x in high_pos))
            p_txt = f"**{pseudo}** accorde une vraie place à {_human_join_list(lbls[:3])} dans son quotidien et a vraiment envie de le partager à deux."
            if aff:
                sc = [x["compat_score"] for x in high_pos if x.get("compat_score") is not None]
                if sc:
                    avg = sum(sc) / len(sc)
                    if avg >= 78:
                        p_txt += f" C'est d'ailleurs un beau terrain de complicité naturelle avec **{comparator_pseudo}**, qui partage ce même élan."
                    elif avg >= 55:
                        p_txt += f" Avec **{comparator_pseudo}**, vos attentes s'accordent plutôt bien dans l'ensemble."
                    else:
                        p_txt += f" Avec **{comparator_pseudo}**, vos rythmes diffèrent un peu ici : un point simple à ajuster ensemble."
            out_paras.append(p_txt)

        if mid_open:
            lbls = list(dict.fromkeys(_clean_human_subject(x["texte"]) for x in mid_open))
            m_txt = f"{tg['pronom'].capitalize()} garde aussi une belle ouverture autour de {_human_join_list(lbls[:3])}, sans contrainte ni rigidité."
            if aff and not high_pos:
                sc = [x["compat_score"] for x in mid_open if x.get("compat_score") is not None]
                if sc:
                    avg = sum(sc) / len(sc)
                    if avg >= 75:
                        m_txt += f" Vous êtes d'ailleurs très en phase avec **{comparator_pseudo}** sur cet aspect."
                    elif avg < 55:
                        m_txt += f" Vos façons de voir les choses avec **{comparator_pseudo}** restent un peu différentes ici."
            out_paras.append(m_txt)

        if avoided:
            lbls = list(dict.fromkeys(_clean_human_subject(x["texte"]) for x in avoided))
            a_txt = f"En revanche, {tg['pronom']} préfère éviter {_human_join_list(lbls[:3])}."
            if aff:
                sc = [x["compat_score"] for x in avoided if x.get("compat_score") is not None]
                if sc and (sum(sc) / len(sc)) < 55:
                    a_txt += f" C'est une sensibilité différente de celle de **{comparator_pseudo}**, qu'il sera bon de respecter avec tact."
                elif sc:
                    a_txt += f" **{comparator_pseudo}** partage globalement la même retenue sur ce point."
            out_paras.append(a_txt)

        return out_paras or [_narrate_affinity_pair(pseudo, comparator_pseudo, m_items_list[0], m_items_list[0].get("viewer_axes"), target_sexe=target_sexe, comparator_sexe=comparator_sexe)]

    def _format_answered_block(q_hits, intro_sentence=""):
        paragraphs = []
        if intro_sentence:
            paragraphs.append(intro_sentence)

        top_qs = [q for _, q in q_hits[:10]]
        g_items = [q for q in top_qs if q["type"] == "G"]
        m_items = [q for q in top_qs if q["type"] != "G"]

        for q in top_qs[:8]:
            refs.append({
                "type": "question",
                "label": f"Catégorie {q['classe']} • {q['thematique']}",
                "texte": q["texte"],
                "reponse": "Privé" if q.get("is_private") else (q["reponse_lisible"] + (f" ({q['compat_score']} % d'affinité)" if q.get("compat_score") is not None else ""))
            })

        if g_items:
            g_para = _narrate_taste_bundle(g_items[:8])
            if g_para:
                paragraphs.append(g_para)

        if m_items:
            paragraphs.extend(_narrate_multi_bundle(m_items[:4]))

        if aff and m_items and not g_items:
            scores = [q.get("compat_score") for q in m_items[:4] if q.get("compat_score") is not None]
            if not scores:
                paragraphs.append(
                    f"Ce sera d'ailleurs un sujet intéressant à aborder ensemble, car **{comparator_pseudo}** n'a pas encore exprimé sa propre position sur ces mêmes points."
                )
        return paragraphs

    has_comparator = bool(ctx.get("comparator_pseudo"))
    viewer_sexe_num = int(ctx.get("viewer_sexe_num") or 0)

    def _is_comparable_for_pair(q_dict: dict) -> bool:
        """Exclut des comparaisons les questions réservées à un seul sexe opposé au comparateur (ex: question Homme vs Femme)."""
        if not has_comparator or viewer_sexe_num not in (1, 2):
            return True
        qc = int(q_dict.get("cible") or 0)
        if qc in (1, 2) and qc != viewer_sexe_num:
            return False
        return True

    def _build_detail_payload(answered_hits_list, unanswered_hits_list):
        d_answered = []
        seen_a = set()
        for _, q in answered_hits_list[:1500]:
            if q["id"] in seen_a:
                continue
            if not _is_comparable_for_pair(q):
                continue
            seen_a.add(q["id"])
            is_priv = bool(q.get("is_private"))
            q_type_val = q.get("type") or "MULTI"
            d_answered.append({
                "id": q["id"],
                "classe": q["classe"],
                "cible": q.get("cible", 0),
                "type": q_type_val,
                "thematique": q["thematique"],
                "sujet": q["sujet"],
                "texte": q["texte"],
                "member_answer": "Privé" if is_priv else q["reponse_lisible"],
                "member_answer_lines": ["Privé"] if is_priv else (q.get("reponse_lines") or [q["reponse_lisible"]]),
                "member_is_private": is_priv,
                "member_note": None if is_priv else (q.get("note") or None),
                "viewer_answer": q.get("viewer_reponse_lisible") or "Non répondu",
                "viewer_answer_lines": q.get("viewer_reponse_lines") or ["Non répondu"],
                "compat_score": q.get("compat_score")
            })
        d_unans = []
        seen_u = set()
        for _, uq in unanswered_hits_list[:400]:
            if uq["id"] in seen_u:
                continue
            if not _is_comparable_for_pair(uq):
                continue
            seen_u.add(uq["id"])
            q_type_val = uq.get("type") or "MULTI"
            d_unans.append({
                "id": uq["id"],
                "classe": uq["classe"],
                "cible": uq.get("cible", 0),
                "type": q_type_val,
                "thematique": uq["thematique"],
                "sujet": uq["sujet"],
                "texte": uq["texte"],
                "viewer_answer": uq.get("viewer_reponse_lisible") or "Non répondu",
                "viewer_answer_lines": uq.get("viewer_reponse_lines") or ["Non répondu"]
            })
        return d_answered, d_unans

    def _finish_local(text_res, ans_hits_for_detail=None, unans_hits_for_detail=None):
        if ans_hits_for_detail is None:
            ans_hits_for_detail = direct_q if direct_q else (related_q if related_q else [(1.0, q) for q in detailed])
        if unans_hits_for_detail is None:
            unans_hits_for_detail = unans_to_report if unans_to_report else ([(1.0, uq) for uq in unanswered] if (is_compat_q or is_summary_q) else [])
        d_ans, d_unans = _build_detail_payload(ans_hits_for_detail, unans_hits_for_detail)
        if unans_to_report:
            total_unans_cnt = sum(1 for _, uq in unans_to_report if _is_comparable_for_pair(uq))
        elif is_compat_q or is_summary_q:
            total_unans_cnt = sum(1 for uq in unanswered if _is_comparable_for_pair(uq))
        else:
            total_unans_cnt = 0
        return {
            "answer": text_res,
            "refs": refs,
            "unanswered_refs": unanswered_refs,
            "detail_answered": d_ans,
            "detail_unanswered": d_unans,
            "detail_unanswered_total": total_unans_cnt
        }

    # 2. Cas compatibilité globale / points communs / vigilance
    if is_compat_q and aff and not direct_q:
        sc_glob = aff.get("score_global", 0)
        if sc_glob >= 85:
            intro = f"Entre **{pseudo}** et **{comparator_pseudo}**, il se dégage une vraie belle évidence : vos deux personnalités résonnent avec beaucoup d'harmonie."
        elif sc_glob >= 70:
            intro = f"**{pseudo}** et **{comparator_pseudo}** forment un duo très prometteur, avec de solides affinités naturelles pour construire quelque chose de complice."
        elif sc_glob >= 55:
            intro = f"Entre **{pseudo}** et **{comparator_pseudo}**, on ressent un bel équilibre entre des goûts partagés et des tempéraments qui se complètent avec nuance."
        else:
            intro = f"**{pseudo}** et **{comparator_pseudo}** ont deux univers bien distincts : votre relation demandera surtout du dialogue et de la curiosité mutuelle pour apprivoiser vos différences."
        paragraphs = [intro]

        if aff.get("points_de_fusion"):
            # Diversifier les points de fusion par sujet/parent pour éviter les redondances de sous-questions
            pf_all = aff["points_de_fusion"]
            pf_picked = []
            seen_subj = set()
            for x in pf_all:
                key_s = (x.get("thematique") or "", x.get("sujet") or "")
                if key_s not in seen_subj:
                    seen_subj.add(key_s)
                    pf_picked.append(x)
                if len(pf_picked) >= 3:
                    break
            pf = pf_picked if pf_picked else pf_all[:3]
            pf_txt = _human_join_list([_clean_human_subject(x["texte"]) for x in pf if x.get("texte")])
            paragraphs.append(
                f"Vos plus beaux points de complicité se retrouvent spontanément autour de {pf_txt} — autant de moments simples où vous vous sentez tout de suite à l'aise ensemble."
            )
            for x in pf:
                refs.append({"type": "fusion", "label": f"{x['thematique']} • {x['sujet']}", "texte": x["texte"], "reponse": f"Affinité {x['score']}%"})

        if aff.get("zones_de_vigilance"):
            zv = aff["zones_de_vigilance"][:2]
            zv_txt = _human_join_list([_clean_human_subject(x["texte"]) for x in zv if x.get("texte")])
            paragraphs.append(
                f"Là où il faudra un peu plus d'écoute et de douceur, c'est du côté de {zv_txt}, où vos attentes ne suivent pas tout à fait le même rythme."
            )
            for x in zv:
                refs.append({"type": "vigilance", "label": f"{x['thematique']} • {x['sujet']}", "texte": x["texte"], "reponse": f"Affinité {x['score']}%"})

        id_compat = aff.get("identity_compatibility") or {}
        id_sc = id_compat.get("compatibility_score")
        if id_sc is not None:
            if id_sc >= 85:
                paragraphs.append("Dans vos repères de vie et ce que chacun recherche au quotidien, vous êtes d'ailleurs pleinement en phase l'un avec l'autre.")
            elif id_sc >= 60:
                paragraphs.append("Vos modes de vie s'accordent globalement bien, même s'il existe quelques petits critères personnels qui sortent de vos habitudes habituelles.")
            else:
                paragraphs.append("Sur vos habitudes de vie et critères personnels, vous sortez un peu de vos repères classiques — à voir si la magie du caractère l'emporte sur les habitudes.")
        return _finish_local("\n\n".join(paragraphs), [(1.0, q) for q in detailed], [(1.0, uq) for uq in unanswered])

    # 3. Cas portrait / résumé global
    if is_summary_q and not direct_q:
        paragraphs = []
        intro_parts = []
        if p.get("age"):
            intro_parts.append(f"{p['age']} ans")
        if p.get("ville"):
            intro_parts.append(f"qui vit à {p['ville']}")
        genre_nom = "une femme" if target_sexe in (2, "2", "Femme", "F") else ("un homme" if target_sexe in (1, "1", "Homme", "M") else "une personne")
        head = f"**{pseudo}** est {genre_nom}"
        if intro_parts:
            head += f" de {intro_parts[0]}" + (f" {intro_parts[1]}" if len(intro_parts) > 1 else "")
        if p.get("statut"):
            head += f", actuellement {p['statut'].lower()}"
        head += "."
        if p.get("bio"):
            head += f" {tg['pronom'].capitalize()} se présente avec ces mots : « {p['bio']} »."
        paragraphs.append(head)

        if p.get("aime_chez_moi") and p.get("aime_pas_chez_moi"):
            paragraphs.append(
                f"Sur le plan humain, {tg['pronom']} met en avant « {p['aime_chez_moi']} », tout en confiant avec authenticité ce petit point qu'{tg['pronom']} aimerait adoucir : « {p['aime_pas_chez_moi']} »."
            )
        elif p.get("aime_chez_moi"):
            paragraphs.append(f"Sur le plan humain, {tg['pronom']} met volontiers en avant « {p['aime_chez_moi']} ».")
        elif p.get("aime_pas_chez_moi"):
            paragraphs.append(f"Avec franchise, {tg['pronom']} reconnaît ce petit point personnel : « {p['aime_pas_chez_moi']} ».")

        if id_self:
            for x in id_self[:3]:
                refs.append({"type": "identite", "label": "Catégorie 8 • + sur moi", "texte": x["question"], "reponse": x["reponse"]})
            rythme = next((x["reponse"] for x in id_self if "rythme" in x["question"].lower()), None)
            cadre = next((x["reponse"] for x in id_self if "cadre" in x["question"].lower()), None)
            if rythme or cadre:
                rc_parts = []
                if rythme:
                    rc_parts.append(f"un rythme plutôt « {rythme.lower()} »")
                if cadre:
                    rc_parts.append(f"une envie de vivre dans un cadre « {cadre.lower()} »")
                paragraphs.append(f"Dans sa vie de tous les jours, {tg['pronom']} se reconnaît dans " + " avec ".join(rc_parts) + ".")

        if detailed:
            # Diversifier les coups de cœur (priorité aux questions principales et sujets distincts)
            favs_g_raw = [q for q in detailed if not q.get("is_private") and q["type"] == "G" and q["axes"].get("G") == 4]
            favs_g_raw.sort(key=lambda q: (1 if q.get("n_quest_lie") else 0, q["id"]))
            favs_g = []
            seen_g_subj = set()
            for q in favs_g_raw:
                key_gs = (q.get("sujet") or "", q.get("n_quest_lie") or q["id"])
                if key_gs not in seen_g_subj:
                    seen_g_subj.add(key_gs)
                    favs_g.append(q)
                if len(favs_g) >= 4:
                    break
            favs_m = [q for q in detailed if not q.get("is_private") and q["type"] != "G" and (q["axes"].get("A") in (4, 5) or q["axes"].get("D") in (4, 5))]
            highlights = []
            if favs_g:
                highlights.append(f"Côté plaisirs simples, {tg['pronom']} aime particulièrement {_human_join_list([_clean_human_subject(q['texte']) for q in favs_g])}.")
            if favs_m:
                highlights.append(_narrate_question_stance(pseudo, favs_m[0]["type"], favs_m[0]["axes"], favs_m[0]["texte"], is_second_person_intro=False, sexe_val=target_sexe))
            if highlights:
                paragraphs.append(" ".join(highlights))
            for q in (favs_g[:2] + favs_m[:2]):
                refs.append({"type": "question", "label": f"Catégorie {q['classe']} • {q['thematique']}", "texte": q["texte"], "reponse": q["reponse_lisible"]})
        elif ctx["percentage_classes"]:
            pct_names = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in ctx["percentage_classes"]]
            paragraphs.append(f"Le détail des réponses aux questionnaires n'est pas accessible car l'accord est en mode **Pourcentage (%) uniquement** sur **{_human_join_list(pct_names)}**.")
        return _finish_local("\n\n".join(paragraphs), [(1.0, q) for q in detailed], [(1.0, uq) for uq in unanswered])

    # 4. Cas préférences / goûts extrêmes (qu'est-ce qu'il adore / déteste) sans mot-clé ciblé
    if is_taste_extreme_q and not direct_q:
        want_negative = _ai_has_token_or_phrase(all_tokens_set, q_norm, ["deteste", "n aime pas", "allergie", "allergies", "allergique", "evite", "refus", "impossible"])
        want_positive = _ai_has_token_or_phrase(all_tokens_set, q_norm, ["adore", "passion", "passions", "envie", "accro"]) or not want_negative
        matches = []
        for q in detailed:
            if q.get("is_private"):
                continue
            g_val = q["axes"].get("G")
            a_val = q["axes"].get("A")
            d_val = q["axes"].get("D")
            if want_negative and (g_val in (2, 5, 6) or a_val == 9 or d_val in (1, 9)):
                matches.append(q)
            elif want_positive and (g_val in (1, 4) or a_val in (4, 5) or d_val in (4, 5)):
                matches.append(q)
        if matches:
            hits = [(5.0, m) for m in matches]
            paragraphs = _format_answered_block(hits)
            _append_unanswered_notice(paragraphs)
            return _finish_local("\n\n".join(paragraphs), hits, unans_to_report)

    # 5. Question sur l'identité / fiche (+ sur moi)
    if is_identity_q or (scored_id_direct and not direct_q):
        id_parts = []
        if is_identity_q:
            if _ai_has_token_or_phrase(all_tokens_set, q_norm, ["age", "ans", "naissance"]) and p.get("age") is not None:
                id_parts.append(f"**{pseudo}** a **{p['age']} ans**")
            if _ai_has_token_or_phrase(all_tokens_set, q_norm, ["ville", "habite", "habiter", "commune"]) and p.get("ville"):
                id_parts.append(f"{tg['pronom']} vit à **{p['ville']}**")
            if _ai_has_token_or_phrase(all_tokens_set, q_norm, ["statut", "celibataire"]) and p.get("statut"):
                id_parts.append(f"{tg['pronom']} est actuellement {p['statut'].lower()}")
            if _ai_has_token_or_phrase(all_tokens_set, q_norm, ["qualite", "qualites"]) and p.get("aime_chez_moi"):
                id_parts.append(f"{tg['pronom']} apprécie particulièrement chez {tg['lui_elle']} : {p['aime_chez_moi'].lower()}")
            if _ai_has_token_or_phrase(all_tokens_set, q_norm, ["defaut", "defauts"]) and p.get("aime_pas_chez_moi"):
                id_parts.append(f"{tg['pronom']} sourit de son petit défaut : {p['aime_pas_chez_moi'].lower()}")
        paragraphs = []
        if id_parts:
            paragraphs.append("Dans sa présentation, " + " et ".join(id_parts) + ".")
        for _, item in scored_id_direct[:3]:
            paragraphs.append(f"Sur le plan personnel, {tg['pronom']} se décrit plutôt comme « {item['reponse']} » ({item['question'].lower()}).")
            refs.append({"type": "identite", "label": "Catégorie 8 • + sur moi", "texte": item["question"], "reponse": item["reponse"]})
        if paragraphs:
            if direct_q:
                paragraphs.extend(_format_answered_block(direct_q))
            _append_unanswered_notice(paragraphs)
            return _finish_local("\n\n".join(paragraphs), direct_q or [], unans_to_report)

    # 6. Réponses ciblées dans le questionnaire (directes et/ou connexes)
    if direct_q or related_q:
        chosen_hits = direct_q if direct_q else related_q
        intro_txt = ""
        if not direct_q:
            intro_txt = (
                f"**{pseudo}** n'a pas encore donné son avis sur ce point exact, mais ce qu'{tg['pronom']} exprime "
                f"dans des envies toutes proches éclaire déjà joliment sa personnalité :"
            )
        paragraphs = _format_answered_block(chosen_hits, intro_txt)
        _append_unanswered_notice(paragraphs)
        return _finish_local("\n\n".join(paragraphs), chosen_hits, unans_to_report)

    # 7. Cas où les catégories accessibles sont uniquement en mode Pourcentage (%) sans détail des réponses
    if ctx["percentage_classes"] and not detailed:
        pct_names = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in ctx["percentage_classes"]]
        paragraphs = [
            f"Je ne peux pas répondre à cette question concernant **{pseudo}** : ce match autorise uniquement les résultats globaux (**mode %**, sans accès au détail des réponses) sur **{_human_join_list(pct_names)}**."
        ]
        if blocked_classes:
            blocked_cls_lbls = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in blocked_classes]
            paragraphs.append(f"L'accès aux questions IA est également non autorisé pour : **{_human_join_list(blocked_cls_lbls)}**.")
        return _finish_local("\n\n".join(paragraphs), [], [])

    # 8. Aucune réponse fournie en rapport
    ack_prefix = "Je comprends, recadrons directement : " if had_feedback_remark else ""
    detail_cls_names = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id, m in sorted(ctx.get("class_modes", {}).items()) if m == "detail"]
    pct_cls_names = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in ctx.get("percentage_classes", [])]
    paragraphs = [
        f"{ack_prefix}**{pseudo}** n'a pas encore répondu à de question correspondant à votre demande dans les catégories détaillées autorisées ({_human_join_list(detail_cls_names) if detail_cls_names else 'périmètre actuel'})."
    ]
    if pct_cls_names:
        paragraphs.append(f"Pour **{_human_join_list(pct_cls_names)}**, seul le mode **Pourcentage (%)** est actif (pas d'accès au détail des réponses).")
    if blocked_classes:
        blocked_cls_lbls = [_AI_CLASS_NAMES.get(c_id, f"Catégorie {c_id}") for c_id in blocked_classes]
        paragraphs.append(f"Accès non autorisé pour : **{_human_join_list(blocked_cls_lbls)}**.")
    return _finish_local("\n\n".join(paragraphs), [], unans_to_report)


def answer_ai_about_member(target_id: int, question: str, viewer_id=None, match_id=None, admin_mode: bool = False, sim_classes=None, sim_restitution="detail", actor_id=None, history=None):
    """Répond à une question IA sur un membre en respectant strictement l'accord de match, l'autorisation IA et la confidentialité."""
    question_clean = (question or "").strip()
    if not question_clean:
        return {"error": "Veuillez saisir une question à poser à l'assistant IA."}, 400

    conn = get_db()
    c = conn.cursor()
    try:
        c.execute("SELECT id, pseudo, role FROM profiles WHERE id = ?", (int(target_id),))
        target_prof = c.fetchone()
        if not target_prof:
            return {"error": "Membre ciblé introuvable."}, 404
        if target_prof["role"] == "admin":
            return {"error": "Un compte administrateur ne participe pas aux questionnaires membres."}, 400

        effective_match_id = match_id
        comparator_id = viewer_id

        private_allowed_classes = []
        if admin_mode:
            class_modes = _ai_parse_class_modes(sim_classes or "ALL", sim_restitution or "detail")
            if comparator_id and int(comparator_id) == int(target_id):
                comparator_id = None
            private_allowed_classes = "ALL"
        else:
            if not viewer_id:
                return {"error": "Profil demandeur requis."}, 400
            if int(viewer_id) == int(target_id):
                return {"error": "Sélectionnez un autre membre avec lequel vous avez un match accepté."}, 400

            c.execute("SELECT id, role FROM profiles WHERE id = ?", (int(viewer_id),))
            viewer_prof = c.fetchone()
            if not viewer_prof or viewer_prof["role"] != "subscriber":
                return {"error": "Cette fonctionnalité est réservée aux abonnés ayant un match accepté."}, 403

            scope = _resolve_match_scope_for_ai(c, int(viewer_id), int(target_id), match_id=match_id)
            if not scope:
                return {"error": "Vous devez avoir un match accepté avec ce membre pour interroger l'IA à son sujet."}, 403
            if scope.get("denied_by_ai_permission"):
                return {"error": "Ce membre n'a pas autorisé la pose de questions via l'assistant IA sur ce match."}, 403
            class_modes = scope["class_modes"]
            effective_match_id = scope["match_id"]
            private_allowed_classes = scope.get("private_allowed_classes") or []

        ctx = _build_member_ai_context(c, int(target_id), class_modes, viewer_id=comparator_id, private_allowed_classes=private_allowed_classes)
        if not ctx:
            return {"error": "Impossible de charger les données du membre."}, 404

        local_res = _answer_ai_locally(question_clean, ctx, history=history)
        cfg_engine, cfg_engine_label = _get_configured_ai_engine_info()
        blocked_hit = local_res.get("blocked_classes_hit") or []

        if blocked_hit:
            answer_text = local_res["answer"]
            engine_name = cfg_engine
            engine_label = cfg_engine_label
        else:
            ext_res = _answer_ai_via_external_llm(question_clean, ctx, history=history, local_res=local_res)
            if ext_res:
                answer_text, engine_name, engine_label = ext_res
            else:
                answer_text = local_res["answer"]
                engine_name = "affinity-local"
                engine_label = "Moteur IA local Affinity (analyse sémantique)"

        scope_summary = {
            "detailed_count": len(ctx["detailed_items"]),
            "unanswered_count": len(ctx.get("unanswered_items") or []),
            "identity_count": len(ctx["identity_self"]),
            "class_modes": {str(k): v for k, v in ctx["class_modes"].items()},
            "percentage_classes": ctx["percentage_classes"],
            "blocked_classes": ctx.get("blocked_classes") or [],
            "blocked_classes_hit": blocked_hit
        }

        # Journalisation horodatée de l'échange dans affinity_ai_exchanges
        created_ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        saved_asker_id = int(comparator_id) if comparator_id else (int(actor_id) if actor_id else int(target_id))
        saved_admin_id = int(actor_id) if (admin_mode and actor_id) else None
        detail_payload = json.dumps({
            "detail_answered": local_res["detail_answered"],
            "detail_unanswered": local_res["detail_unanswered"],
            "detail_unanswered_total": local_res["detail_unanswered_total"],
            "comparator_pseudo": ctx.get("comparator_pseudo") or ("Simulation Admin" if admin_mode else "Demandeur"),
            "has_comparator": bool(comparator_id)
        }, ensure_ascii=False)
        scope_payload = json.dumps(scope_summary, ensure_ascii=False)
        try:
            c.execute("""
                INSERT INTO affinity_ai_exchanges
                (asker_id, target_id, match_id, is_admin_sim, admin_id, question, answer, engine, detail_json, scope_json, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                saved_asker_id,
                int(target_id),
                int(effective_match_id) if effective_match_id else None,
                1 if admin_mode else 0,
                saved_admin_id,
                question_clean,
                answer_text,
                engine_name,
                detail_payload,
                scope_payload,
                created_ts
            ))
            conn.commit()
        except Exception as log_err:
            print(f"[AI-LOG] Erreur enregistrement échange IA : {log_err}")

        return {
            "ok": True,
            "target_id": int(target_id),
            "target_pseudo": ctx["profile"]["pseudo"],
            "comparator_pseudo": ctx.get("comparator_pseudo") or "Demandeur",
            "match_id": effective_match_id,
            "admin_mode": bool(admin_mode),
            "engine": engine_name,
            "engine_label": engine_label,
            "blocked_classes_hit": blocked_hit,
            "created_at": created_ts,
            "answer": answer_text,
            "references": local_res["refs"][:6],
            "unanswered_questions": local_res["unanswered_refs"][:8],
            "detail_answered": local_res["detail_answered"],
            "detail_unanswered": local_res["detail_unanswered"],
            "detail_unanswered_total": local_res["detail_unanswered_total"],
            "suggestions": _build_ai_suggestions(ctx),
            "scope_summary": scope_summary
        }, 200
    finally:
        conn.close()

# ==========================================
# ==========================================
class AffinityHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=STATIC_DIR, **kwargs)

    def log_message(self, format, *args):
        # Évite les crashs si stderr est fermé ou indisponible
        if sys.stderr:
            try:
                sys.stderr.write("%s - - [%s] %s\n" % (self.address_string(), self.log_date_time_string(), format % args))
            except Exception:
                pass

    def get_auth_token(self):
        auth_header = self.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            return auth_header[7:].strip()
        return None

    def get_current_user(self):
        token = self.get_auth_token()
        return get_session_profile(token, is_production=self._is_production_request())

    def _send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def _is_production_request(self):
        """Détecte de façon fiable si la requête cible la production (APP_ENV ou nom de domaine prod)."""
        if APP_ENV == "production":
            return True
        if APP_ENV == "test":
            return False
        raw_host = (self.headers.get("X-Forwarded-Host") or self.headers.get("Host") or "").strip().lower()
        host = raw_host.split(",")[0].strip().split(":")[0]
        return host in (
            "affinity30.fr", "www.affinity30.fr",
            "affinity30.com", "www.affinity30.com",
            "affinity30.net", "www.affinity30.net",
            "affinity-3l9i.onrender.com",
        )

    def _maybe_redirect_secondary_domain(self):
        """Redirige en 301 les domaines secondaires (.com / .net) vers le domaine canonique affinity30.fr."""
        raw_host = (self.headers.get("X-Forwarded-Host") or self.headers.get("Host") or "").strip().lower()
        # Gestion d'éventuels hôtes multiples dans X-Forwarded-Host et suppression du port
        host = raw_host.split(",")[0].strip().split(":")[0]
        if host in ("affinity30.com", "www.affinity30.com", "affinity30.net", "www.affinity30.net"):
            target_path = self.path if self.path.startswith("/") else f"/{self.path}"
            target_url = f"https://affinity30.fr{target_path}"
            self.send_response(301)
            self.send_header("Location", target_url)
            self.send_header("Cache-Control", "public, max-age=3600")
            self.end_headers()
            return True
        return False

    def do_HEAD(self):
        if self._maybe_redirect_secondary_domain():
            return
        return super().do_HEAD()

    def do_GET(self):
        if self._maybe_redirect_secondary_domain():
            return
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        
        if path.startswith("/api/"):
            # Diagnostic de santé et d'environnement (Render Prod / Test / Local)
            if path == "/api/health":
                eng_code, eng_lbl = _get_configured_ai_engine_info()
                is_prod_req = self._is_production_request()
                timeout_min = get_inactivity_timeout_minutes()
                return self._send_json({
                    "ok": True,
                    "env": APP_ENV,
                    "is_test": APP_ENV == "test",
                    "is_production": is_prod_req,
                    "registration_enabled": not is_prod_req,
                    "inactivity_timeout_minutes": timeout_min,
                    "inactivity_timeout_active": bool(is_prod_req and timeout_min > 0),
                    "database_exists": os.path.exists(DB_PATH),
                    "ai_engine": eng_code,
                    "ai_engine_label": eng_lbl
                })

            # Session actuelle de l'utilisateur connecté
            if path == "/api/auth/me":
                is_prod_req = self._is_production_request()
                token = self.get_auth_token()
                user, reason, timeout_min = get_session_profile_with_reason(token, is_production=is_prod_req)
                if not user:
                    if reason == "inactivity_timeout":
                        return self._send_json({
                            "error": f"Vous avez été déconnecté automatiquement après {timeout_min} minute{'s' if timeout_min > 1 else ''} d'inactivité.",
                            "reason": "inactivity_timeout",
                            "timeout_minutes": timeout_min
                        }, 401)
                    return self._send_json({"error": "Non authentifié"}, 401)
                return self._send_json({
                    "user": user,
                    "is_production": is_prod_req,
                    "inactivity_timeout_minutes": timeout_min,
                    "inactivity_timeout_active": bool(is_prod_req and timeout_min > 0)
                })

            # Diagnostic et vérification de la persistance de stockage
            if path == "/api/system/storage":
                is_persistent = (DB_PATH != SEED_DB_PATH)
                db_size = os.path.getsize(DB_PATH) if os.path.exists(DB_PATH) else 0
                return self._send_json({
                    "database_path": DB_PATH,
                    "is_persistent_disk": is_persistent,
                    "database_exists": os.path.exists(DB_PATH),
                    "database_size_bytes": db_size,
                    "data_dir": DATA_DIR,
                    "seed_db_path": SEED_DB_PATH
                })

            conn = get_db()
            c = conn.cursor()
            
            # --- Référentiel des pays reconnus (France, UE, Hors UE) et départements ---
            if path == "/api/countries":
                conn.close()
                return self._send_json({"countries": ALLOWED_COUNTRIES})

            elif path == "/api/departments":
                conn.close()
                return self._send_json({"departments": [f"{code} - {name}" for code, name in sorted(FRENCH_DEPARTMENTS.items())]})

            # --- Profils ---
            elif path == "/api/profiles":
                c.execute("""
                    SELECT p.id, p.pseudo, p.code_profil, p.avatar, p.role, p.email, p.created_at, p.last_login_at,
                           COALESCE(p.is_ai, 0) as is_ai,
                           (SELECT COUNT(*) FROM connection_history WHERE profile_id = p.id) as login_count,
                           i.prenom, i.nom, i.sexe, i.date_naissance, i.ville, i.statut, i.bio,
                           i.situation_famille, i.recherche_de, i.orientation_sexuelle,
                           i.pays_naissance, i.habite_pays, i.habite_region_dept, i.habite_commune,
                           i.travail_pays, i.travail_region_dept, i.travail_commune,
                           i.taille, i.poids, i.pointure, i.tour_poitrine, i.tour_taille, i.tour_hanches, i.mensurations,
                           i.origines, i.couleur_cheveux, i.style, i.aime_chez_moi, i.aime_pas_chez_moi,
                           (CASE WHEN i.sexe IN (1, 2) AND i.date_naissance IS NOT NULL AND (i.habite_commune IS NOT NULL OR i.ville IS NOT NULL) AND i.bio IS NOT NULL AND TRIM(i.bio) != '' THEN 1 ELSE 0 END) as has_identity,
                           (SELECT COUNT(DISTINCT question_id) FROM answers WHERE profile_id = p.id) as answers_count,
                           (SELECT COUNT(DISTINCT a.question_id) FROM answers a JOIN questions q ON a.question_id = q.id WHERE a.profile_id = p.id AND q.classe = 8) as identity_answers_count,
                           (SELECT COUNT(DISTINCT question_id) FROM identity_answers_self WHERE profile_id = p.id AND (valeur_num IS NOT NULL OR (valeur_text IS NOT NULL AND TRIM(valeur_text) != ''))) as identity_self_count,
                           (SELECT COUNT(DISTINCT question_id) FROM identity_answers_partner WHERE profile_id = p.id AND (indifferent = 1 OR (min_val IS NOT NULL AND max_val IS NOT NULL) OR (options_json IS NOT NULL AND options_json != '[]' AND options_json != ''))) as identity_partner_count,
                           (SELECT COUNT(*) FROM questions WHERE classe = 8) as identity_questions_total,
                           pqa.allowed_packs, pqa.allowed_classes, pqa.allowed_types
                    FROM profiles p
                    LEFT JOIN identity_cards i ON p.id = i.profile_id
                    LEFT JOIN profile_question_access pqa ON p.id = pqa.profile_id
                    ORDER BY p.id ASC
                """)
                raw_profiles = [dict(row) for row in c.fetchall()]
                profiles = []
                for p in raw_profiles:
                    p["is_ai"] = bool(p.get("is_ai") or str(p.get("code_profil") or "").startswith("AFF-IA-") or p.get("avatar") == "IA")
                    p["question_access"] = {
                        "allowed_packs": parse_access_list(p.get("allowed_packs")),
                        "allowed_classes": parse_access_list(p.get("allowed_classes")),
                        "allowed_types": parse_types_list(p.get("allowed_types"))
                    }
                    if p.get("date_naissance"):
                        p_age, _ = validate_birth_date_and_age(p["date_naissance"])
                        p["age"] = p_age
                    else:
                        p["age"] = None
                    p["identity_self_answers_count"] = max(p.get("identity_answers_count", 0), p.get("identity_self_count", 0))
                    p["identity_partner_answers_count"] = p.get("identity_partner_count", 0)

                    p_sexe = p.get("sexe") or 0
                    tot_p = 12 if p_sexe == 1 else (13 if p_sexe == 2 else 14)
                    tot_t = 13 if p_sexe == 1 else (12 if p_sexe == 2 else 14)
                    has_card = bool(p_sexe in (1, 2) and p.get("date_naissance") and (p.get("habite_commune") or p.get("ville")) and p.get("bio"))
                    self_cnt = p["identity_self_answers_count"]
                    partner_cnt = p["identity_partner_answers_count"]
                    p_self_pct = round((self_cnt / tot_p) * 100) if tot_p > 0 else 0
                    p_partner_pct = round((partner_cnt / tot_t) * 100) if tot_t > 0 else 0
                    p["has_identity"] = has_card
                    p["self_completion_pct"] = min(100, p_self_pct)
                    p["partner_completion_pct"] = min(100, p_partner_pct)
                    p["is_completed"] = True if p.get("role") == "admin" else bool(has_card and p_self_pct >= 95 and p_partner_pct >= 95)
                    profiles.append(p)
                conn.close()
                return self._send_json({"profiles": profiles})
                
            elif path == "/api/admin/access-requests":
                c.execute("""
                    SELECT ar.*, p.pseudo, p.role, p.code_profil, COALESCE(p.is_ai, 0) as is_ai
                    FROM admin_access_requests ar
                    JOIN profiles p ON ar.profile_id = p.id
                    ORDER BY ar.created_at DESC
                """)
                reqs = [dict(r) for r in c.fetchall()]
                conn.close()
                return self._send_json({"requests": reqs})

            elif path.startswith("/api/profiles/"):
                parts = path.split("/")
                pid = int(parts[3])
                if len(parts) == 4:
                    prof = get_full_profile_data(c, pid)
                    conn.close()
                    if prof:
                        return self._send_json(prof)
                    return self._send_json({"error": "Profil introuvable"}, 404)
                elif len(parts) == 5 and parts[4] == "export":
                    curr_user = self.get_current_user()
                    if not curr_user or (curr_user.get("role") != "admin" and int(curr_user.get("id") or 0) != pid):
                        conn.close()
                        return self._send_json({"error": "Accès non autorisé."}, 403)
                    prof_row = c.execute("SELECT id, code_profil, pseudo, role, email, created_at, last_login_at, consent_accepted_at, consent_version FROM profiles WHERE id = ?", (pid,)).fetchone()
                    if not prof_row:
                        conn.close()
                        return self._send_json({"error": "Profil introuvable."}, 404)
                    ic_row = c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (pid,)).fetchone()
                    pqa_row = c.execute("SELECT * FROM profile_question_access WHERE profile_id = ?", (pid,)).fetchone()
                    id_self = [dict(r) for r in c.execute("SELECT * FROM identity_answers_self WHERE profile_id = ?", (pid,)).fetchall()]
                    id_part = [dict(r) for r in c.execute("SELECT * FROM identity_answers_partner WHERE profile_id = ?", (pid,)).fetchall()]
                    ans_rows = [dict(r) for r in c.execute("SELECT question_id, axis, value, is_private FROM answers WHERE profile_id = ?", (pid,)).fetchall()]
                    note_rows = [dict(r) for r in c.execute("SELECT question_id, note_text, updated_at FROM answer_notes WHERE profile_id = ?", (pid,)).fetchall()]
                    match_rows = [dict(r) for r in c.execute("SELECT id, sender_id, receiver_id, status, proposed_classes, validated_classes, created_at, responded_at FROM match_requests WHERE sender_id = ? OR receiver_id = ?", (pid, pid)).fetchall()]
                    conn.close()
                    return self._send_json({
                        "exported_at": datetime.now(timezone.utc).isoformat(),
                        "profile": dict(prof_row),
                        "identity_card": dict(ic_row) if ic_row else None,
                        "question_access": dict(pqa_row) if pqa_row else None,
                        "identity_answers_self": id_self,
                        "identity_answers_partner": id_part,
                        "answers": ans_rows,
                        "answer_notes": note_rows,
                        "match_requests": match_rows,
                    })
                elif len(parts) == 5 and parts[4] == "admin-notices":
                    curr_user = self.get_current_user()
                    if curr_user and curr_user.get("role") != "admin" and int(curr_user.get("id") or 0) != pid:
                        conn.close()
                        return self._send_json({"error": "Accès non autorisé."}, 403)
                    c.execute("""
                        SELECT id, profile_id, item_type, title, summary, reason, deleted_by_pseudo, created_at
                        FROM admin_deletion_notices
                        WHERE profile_id = ? AND dismissed_at IS NULL
                        ORDER BY created_at DESC, id DESC
                    """, (pid,))
                    notices = [dict(r) for r in c.fetchall()]
                    conn.close()
                    return self._send_json({"notices": notices})
                elif len(parts) == 5 and parts[4] == "activities":
                    curr_user = self.get_current_user()
                    if curr_user and curr_user.get("role") != "admin" and int(curr_user.get("id") or 0) != pid:
                        conn.close()
                        return self._send_json({"error": "Accès non autorisé aux activités d'un autre membre."}, 403)
                    query_params = urllib.parse.parse_qs(parsed.query)
                    limit_val = min(100, max(1, int(query_params.get("limit", ["30"])[0])))
                    c.execute("""
                        SELECT id, profile_id, pseudo, action_category, action_type,
                               COALESCE(nature, CASE WHEN action_category = 'modification' THEN 'Modification' WHEN action_category = 'connexion' THEN 'Connexion' ELSE '1ère saisie' END) as nature,
                               target_id, target_label, summary, created_at
                        FROM user_actions_history
                        WHERE profile_id = ?
                        ORDER BY created_at DESC, id DESC
                        LIMIT ?
                    """, (pid, limit_val))
                    acts = [dict(r) for r in c.fetchall()]
                    c.execute("SELECT COUNT(*) as cnt FROM user_actions_history WHERE profile_id = ?", (pid,))
                    tot = c.fetchone()["cnt"]
                    conn.close()
                    return self._send_json({"activities": acts, "total": tot})
                elif len(parts) == 5 and parts[4] == "identity":
                    c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (pid,))
                    card = c.fetchone()
                    conn.close()
                    card_dict = dict(card) if card else {}
                    if card_dict.get("date_naissance"):
                        c_age, _ = validate_birth_date_and_age(card_dict["date_naissance"])
                        card_dict["age"] = c_age
                    return self._send_json(card_dict)
                elif len(parts) == 5 and parts[4] == "catalog-access":
                    c.execute("SELECT * FROM profile_question_access WHERE profile_id = ?", (pid,))
                    pqa = c.fetchone()
                    allowed_packs = parse_access_list(pqa["allowed_packs"] if pqa else "ALL")
                    allowed_classes = parse_access_list(pqa["allowed_classes"] if pqa else "ALL")

                    c.execute("SELECT sexe FROM identity_cards WHERE profile_id = ?", (pid,))
                    card_row = c.fetchone()
                    prof_sexe = int(card_row["sexe"] or 0) if card_row else 0
                    cible_clause = "AND cible IN (0, 1)" if prof_sexe == 1 else ("AND cible IN (0, 2)" if prof_sexe == 2 else "")

                    # Demandes en attente auprès de l'administrateur
                    c.execute("SELECT target_type, target_value, action_type FROM admin_access_requests WHERE profile_id = ? AND status = 'pending'", (pid,))
                    pending_reqs = [dict(r) for r in c.fetchall()]

                    # Questions déjà répondues par ce profil
                    c.execute("SELECT DISTINCT question_id FROM answers WHERE profile_id = ?", (pid,))
                    answered_qids = set(row["question_id"] for row in c.fetchall())

                    c.execute("SELECT * FROM question_packs ORDER BY id ASC")
                    all_packs = [dict(row) for row in c.fetchall()]
                    packs_res = []
                    for pk in all_packs:
                        has_pk = (allowed_packs == "ALL") or (pk["id"] in allowed_packs)
                        c.execute(f"SELECT id, classe FROM questions WHERE id > 0 AND pack_id = ? AND classe != 8 AND status = 'validated' {cible_clause}", (pk["id"],))
                        pk_rows = [dict(r) for r in c.fetchall()]
                        cnt = len(pk_rows)
                        pk_allowed_rows = [
                            q for q in pk_rows
                            if has_pk and (allowed_classes == "ALL" or q["classe"] in allowed_classes)
                        ]
                        pk_allowed_cnt = len(pk_allowed_rows)
                        pk_answered_cnt = sum(
                            1 for q in (pk_allowed_rows if (has_pk and pk_allowed_cnt < cnt) else pk_rows)
                            if q["id"] in answered_qids
                        )

                        # Vérifier s'il y a une demande en attente
                        pk_pending = next((r for r in pending_reqs if r["target_type"] == "pack" and str(r["target_value"]) == str(pk["id"])), None)

                        packs_res.append({
                            "id": pk["id"],
                            "code": pk["code"],
                            "nom": pk["nom"],
                            "description": pk.get("description", ""),
                            "count": cnt,
                            "allowed_count": pk_allowed_cnt,
                            "answered_count": pk_answered_cnt,
                            "has_access": has_pk,
                            "has_pending": pk_pending is not None,
                            "pending_action": pk_pending["action_type"] if pk_pending else None
                        })

                    classe_names = {
                        0: "Catégorie 0 - Non définies",
                        1: "Catégorie 1 - Au quotidien",
                        2: "Catégorie 2 - Personnelles",
                        3: "Catégorie 3 - Intimes",
                        4: "Catégorie 4 - Privées",
                        5: "Catégorie 5 - A caractère sexuel",
                        8: "Catégorie 8 - Identité",
                        9: "Catégorie 9 - Interdits / Fantasmes"
                    }
                    c.execute(f"SELECT DISTINCT classe FROM questions WHERE id > 0 AND classe != 8 AND status = 'validated' {cible_clause} ORDER BY classe ASC")
                    db_classes = [row["classe"] for row in c.fetchall()]
                    classes_res = []
                    for cl in db_classes:
                        has_cl = (allowed_classes == "ALL") or (cl in allowed_classes)
                        c.execute(f"SELECT id, thematique, sujet, pack_id FROM questions WHERE id > 0 AND classe = ? AND status = 'validated' {cible_clause} ORDER BY thematique ASC", (cl,))
                        q_rows = [dict(r) for r in c.fetchall()]
                        cnt = len(q_rows)
                        cl_allowed_rows = [
                            q for q in q_rows
                            if has_cl and (allowed_packs == "ALL" or q["pack_id"] in allowed_packs)
                        ]
                        allowed_in_class = len(cl_allowed_rows)
                        answered_in_class = sum(
                            1 for q in (cl_allowed_rows if (has_cl and allowed_in_class < cnt) else q_rows)
                            if q["id"] in answered_qids
                        )

                        # Grouper les thématiques de cette catégorie
                        th_map = {}
                        for q in q_rows:
                            raw_th = q["thematique"] or "Divers"
                            th_name = "Goûts" if raw_th in ("Gouts", "Goûts") else raw_th
                            if th_name not in th_map:
                                th_map[th_name] = {"thematique": th_name, "total": 0, "answered": 0}
                            th_map[th_name]["total"] += 1
                            if q["id"] in answered_qids:
                                th_map[th_name]["answered"] += 1

                        cl_pending = next((r for r in pending_reqs if r["target_type"] == "classe" and str(r["target_value"]) == str(cl)), None)

                        classes_res.append({
                            "classe": cl,
                            "nom": classe_names.get(cl, f"Catégorie {cl}"),
                            "label": classe_names.get(cl, f"Catégorie {cl}"),
                            "count": cnt,
                            "allowed_count": allowed_in_class,
                            "answered_count": answered_in_class,
                            "has_access": has_cl,
                            "has_pending": cl_pending is not None,
                            "pending_action": cl_pending["action_type"] if cl_pending else None,
                            "thematiques": list(th_map.values())
                        })

                    c.execute(f"SELECT id, thematique, sujet, classe, pack_id FROM questions WHERE classe != 8 AND status = 'validated' {cible_clause} ORDER BY thematique ASC, sujet ASC")
                    items = [dict(row) for row in c.fetchall()]
                    thematiques_dict = {}
                    total_eligible_catalog = 0
                    allowed_eligible_catalog = 0
                    answered_allowed_catalog = 0
                    for it in items:
                        raw_th = it["thematique"] or "Divers"
                        th = "Goûts" if raw_th in ("Gouts", "Goûts") else raw_th
                        if th not in thematiques_dict:
                            thematiques_dict[th] = []
                        has_it = (
                            (allowed_packs == "ALL" or it["pack_id"] in allowed_packs) and
                            (allowed_classes == "ALL" or it["classe"] in allowed_classes)
                        )
                        is_ans = it["id"] in answered_qids
                        total_eligible_catalog += 1
                        if has_it:
                            allowed_eligible_catalog += 1
                            if is_ans:
                                answered_allowed_catalog += 1
                        thematiques_dict[th].append({
                            "id": it["id"],
                            "sujet": it["sujet"],
                            "classe": it["classe"],
                            "classe_label": classe_names.get(it["classe"], f"Catégorie {it['classe']}"),
                            "pack_id": it["pack_id"],
                            "has_access": has_it,
                            "is_answered": is_ans
                        })

                    thematiques_res = []
                    for th, q_list in thematiques_dict.items():
                        # Regrouper par sujet
                        subj_map = {}
                        for q in q_list:
                            s_name = q["sujet"]
                            if s_name not in subj_map:
                                subj_map[s_name] = {
                                    "sujet": s_name,
                                    "classe": q["classe"],
                                    "classe_label": q["classe_label"],
                                    "pack_id": q["pack_id"],
                                    "has_access": q["has_access"],
                                    "total_questions": 0,
                                    "allowed_questions": 0,
                                    "answered_questions": 0
                                }
                            subj_map[s_name]["total_questions"] += 1
                            if q["has_access"]:
                                subj_map[s_name]["allowed_questions"] += 1
                                subj_map[s_name]["has_access"] = True
                            if q["is_answered"]:
                                subj_map[s_name]["answered_questions"] += 1

                        sujets = list(subj_map.values())
                        for s in sujets:
                            s["has_access"] = s["allowed_questions"] > 0 and s["allowed_questions"] == s["total_questions"]
                            full_target = f"{th} - {s['sujet']}"
                            s_pending = next((r for r in pending_reqs if r["target_type"] == "thematique" and r["target_value"] == full_target), None)
                            s["has_pending"] = s_pending is not None
                            s["pending_action"] = s_pending["action_type"] if s_pending else None

                        all_access = all(s["has_access"] for s in sujets)
                        some_access = any(s["allowed_questions"] > 0 for s in sujets)
                        th_total = sum(s["total_questions"] for s in sujets)
                        th_allowed = sum(s["allowed_questions"] for s in sujets)
                        th_answered = sum(s["answered_questions"] for s in sujets)

                        thematiques_res.append({
                            "thematique": th,
                            "sujets": sujets,
                            "has_access": all_access,
                            "partial_access": some_access and not all_access,
                            "total_questions": th_total,
                            "allowed_questions": th_allowed,
                            "answered_questions": th_answered
                        })

                    conn.close()
                    return self._send_json({
                        "profile_id": pid,
                        "total_questions": total_eligible_catalog,
                        "allowed_questions": allowed_eligible_catalog,
                        "answered_allowed_questions": answered_allowed_catalog,
                        "packs": packs_res,
                        "classes": classes_res,
                        "thematiques": thematiques_res,
                        "catalog": thematiques_res
                    })
                elif len(parts) == 5 and parts[4] == "access-requests":
                    c.execute("""
                        SELECT * FROM admin_access_requests
                        WHERE profile_id = ?
                        ORDER BY created_at DESC
                    """, (pid,))
                    reqs = [dict(r) for r in c.fetchall()]
                    conn.close()
                    return self._send_json({"requests": reqs})
                elif len(parts) == 5 and parts[4] == "answers":
                    c.execute("""
                        SELECT question_id, axis, value, COALESCE(is_private, 0) as is_private
                        FROM answers WHERE profile_id = ?
                    """, (pid,))
                    answers = [dict(row) for row in c.fetchall()]
                    priv_qids = sorted({r["question_id"] for r in answers if r.get("is_private")})
                    c.execute("SELECT question_id, note FROM answer_notes WHERE profile_id = ? AND TRIM(note) != ''", (pid,))
                    notes_map = {str(r["question_id"]): r["note"] for r in c.fetchall()}
                    conn.close()
                    return self._send_json({"answers": answers, "private_question_ids": priv_qids, "notes": notes_map})
                elif len(parts) == 5 and parts[4] == "identity-answers":
                    c.execute("SELECT * FROM identity_answers_self WHERE profile_id = ?", (pid,))
                    self_rows = [dict(r) for r in c.fetchall()]
                    self_dict = {
                        str(r["question_id"]): {
                            "valeur_num": r["valeur_num"],
                            "valeur_text": r["valeur_text"]
                        } for r in self_rows
                    }

                    c.execute("SELECT * FROM identity_answers_partner WHERE profile_id = ?", (pid,))
                    partner_rows = [dict(r) for r in c.fetchall()]
                    partner_dict = {
                        str(r["question_id"]): {
                            "min_val": r["min_val"],
                            "max_val": r["max_val"],
                            "options": json.loads(r["options_json"]) if r["options_json"] else [],
                            "indifferent": bool(r["indifferent"])
                        } for r in partner_rows
                    }

                    # Sexe et orientation sexuelle du profil (stockés dans identity_cards)
                    c.execute("SELECT sexe, COALESCE(orientation_sexuelle, '') as orientation_sexuelle FROM identity_cards WHERE profile_id = ?", (pid,))
                    prof_row = c.fetchone()
                    prof_sexe = prof_row["sexe"] if prof_row and prof_row["sexe"] is not None else 0
                    prof_orient = (prof_row["orientation_sexuelle"] if prof_row else "") or ""

                    # Questions Type P (pour + sur vous / + sur moi) filtrées selon le sexe
                    # Cible 0 = Mixte, 1 = Homme, 2 = Femme
                    if prof_sexe == 1:
                        c.execute("SELECT id, cible, sujet, texte, type, thematique, config_reponses FROM questions WHERE classe = 8 AND type = 'P' AND cible IN (0, 1) ORDER BY id ASC")
                    elif prof_sexe == 2:
                        c.execute("SELECT id, cible, sujet, texte, type, thematique, config_reponses FROM questions WHERE classe = 8 AND type = 'P' AND cible IN (0, 2) ORDER BY id ASC")
                    else:
                        c.execute("SELECT id, cible, sujet, texte, type, thematique, config_reponses FROM questions WHERE classe = 8 AND type = 'P' ORDER BY id ASC")
                    qs_self_rows = c.fetchall()

                    # Questions Type T (pour + sur l'autre) : filtrées selon le sexe ET l'orientation sexuelle
                    # Homme hétéro -> cibles (0, 2) ; Homme homo -> cibles (0, 1) ; Femme hétéro -> cibles (0, 1) ; Femme homo -> cibles (0, 2) ; Bi/non défini -> toutes
                    orient_low = prof_orient.strip().lower()
                    partner_cible_allowed = None
                    if prof_sexe == 1:
                        if orient_low.startswith("homo"):
                            partner_cible_allowed = (0, 1)
                        elif orient_low.startswith("bi"):
                            partner_cible_allowed = None
                        else:
                            partner_cible_allowed = (0, 2)
                    elif prof_sexe == 2:
                        if orient_low.startswith("homo"):
                            partner_cible_allowed = (0, 2)
                        elif orient_low.startswith("bi"):
                            partner_cible_allowed = None
                        else:
                            partner_cible_allowed = (0, 1)

                    if partner_cible_allowed is not None:
                        c.execute(f"SELECT id, cible, sujet, texte, type, thematique, config_reponses FROM questions WHERE classe = 8 AND type = 'T' AND cible IN ({partner_cible_allowed[0]}, {partner_cible_allowed[1]}) ORDER BY id ASC")
                    else:
                        c.execute("SELECT id, cible, sujet, texte, type, thematique, config_reponses FROM questions WHERE classe = 8 AND type = 'T' ORDER BY id ASC")
                    qs_partner_rows = c.fetchall()

                    def enrich_q(q_row):
                        q_dict = dict(q_row)
                        cfg_raw = q_dict.get("config_reponses")
                        q_cfg = None
                        if cfg_raw:
                            try:
                                q_cfg = json.loads(cfg_raw)
                            except Exception:
                                pass
                        if not q_cfg:
                            q_cfg = IDENTITY_QUESTIONS_CONFIG.get(q_dict.get("sujet", ""), {})

                        q_dict["config"] = q_cfg
                        q_dict["kind"] = q_cfg.get("mode", "select")
                        q_dict["unit"] = q_cfg.get("unit", "")
                        q_dict["min"] = q_cfg.get("min", 0)
                        q_dict["max"] = q_cfg.get("max", 100)
                        q_dict["step"] = q_cfg.get("step", 1)
                        q_dict["default_min"] = q_cfg.get("default_min", q_dict["min"])
                        q_dict["default_max"] = q_cfg.get("default_max", q_dict["max"])
                        q_dict["options"] = q_cfg.get("options", [])
                        q_dict["dimension"] = q_cfg.get("dimension", q_dict.get("texte", ""))
                        return q_dict

                    questions_self = [enrich_q(r) for r in qs_self_rows]
                    questions_partner = [enrich_q(r) for r in qs_partner_rows]

                    total_features_self = len(questions_self)
                    total_features_partner = len(questions_partner)

                    # Comptage des réponses 'self'
                    answered_self = 0
                    for q in questions_self:
                        qid_str = str(q["id"])
                        v = self_dict.get(qid_str)
                        if v and (v.get("valeur_num") is not None or (v.get("valeur_text") is not None and str(v.get("valeur_text")).strip() != "")):
                            answered_self += 1

                    # Comptage des réponses 'partner'
                    answered_partner = 0
                    for q in questions_partner:
                        qid_str = str(q["id"])
                        v = partner_dict.get(qid_str)
                        if v:
                            is_indiff = bool(v.get("indifferent"))
                            has_range = (v.get("min_val") is not None and v.get("max_val") is not None)
                            has_opts = bool(v.get("options") and len(v.get("options")) > 0)
                            if is_indiff or has_range or has_opts:
                                answered_partner += 1

                    pct_self = round((answered_self / total_features_self) * 100) if total_features_self > 0 else 100
                    pct_partner = round((answered_partner / total_features_partner) * 100) if total_features_partner > 0 else 100

                    conn.close()
                    return self._send_json({
                        "profile_id": pid,
                        "self": self_dict,
                        "partner": partner_dict,
                        "questions_self": questions_self,
                        "questions_partner": questions_partner,
                        "questions": questions_self, # Rétro-compatibilité
                        "config": IDENTITY_QUESTIONS_CONFIG,
                        "total_questions": total_features_self,
                        "total_features_self": total_features_self,
                        "total_features_partner": total_features_partner,
                        "answered_self": answered_self,
                        "answered_partner": answered_partner,
                        "completion_self": pct_self,
                        "completion_partner": pct_partner,
                        "self_completion_pct": pct_self,
                        "partner_completion_pct": pct_partner
                    })
                elif len(parts) == 5 and parts[4] == "question-access":
                    c.execute("SELECT * FROM profile_question_access WHERE profile_id = ?", (pid,))
                    pqa = c.fetchone()
                    conn.close()
                    if pqa:
                        return self._send_json({
                            "profile_id": pid,
                            "allowed_packs": parse_access_list(pqa["allowed_packs"]),
                            "allowed_classes": parse_access_list(pqa["allowed_classes"]),
                            "allowed_types": parse_types_list(pqa["allowed_types"])
                        })
                    else:
                        return self._send_json({
                            "profile_id": pid,
                            "allowed_packs": "ALL",
                            "allowed_classes": "ALL",
                            "allowed_types": "ALL"
                        })
                elif len(parts) == 5 and parts[4] == "match-requests":
                    # Demandes reçues par ce profil
                    c.execute("""
                        SELECT mr.*, p.pseudo as sender_pseudo, p.avatar as sender_avatar, p.role as sender_role,
                               pr.pseudo as receiver_pseudo,
                               i.prenom as sender_prenom, i.nom as sender_nom, i.ville as sender_ville,
                               i.statut as sender_statut, i.bio as sender_bio
                        FROM match_requests mr
                        JOIN profiles p ON mr.sender_id = p.id
                        LEFT JOIN profiles pr ON mr.receiver_id = pr.id
                        LEFT JOIN identity_cards i ON mr.sender_id = i.profile_id
                        WHERE mr.receiver_id = ? AND (mr.is_admin_discreet = 0 OR mr.is_admin_discreet IS NULL)
                        ORDER BY mr.created_at DESC
                    """, (pid,))
                    raw_received = [dict(row) for row in c.fetchall()]

                    # Demandes envoyées par ce profil
                    c.execute("""
                        SELECT mr.*, p.pseudo as receiver_pseudo, p.avatar as receiver_avatar, p.role as receiver_role,
                               ps.pseudo as sender_pseudo,
                               i.prenom as receiver_prenom, i.nom as receiver_nom, i.ville as receiver_ville,
                               i.statut as receiver_statut, i.bio as receiver_bio
                        FROM match_requests mr
                        JOIN profiles p ON mr.receiver_id = p.id
                        LEFT JOIN profiles ps ON mr.sender_id = ps.id
                        LEFT JOIN identity_cards i ON mr.receiver_id = i.profile_id
                        WHERE mr.sender_id = ? AND (mr.is_admin_discreet = 0 OR mr.is_admin_discreet IS NULL)
                        ORDER BY mr.created_at DESC
                    """, (pid,))
                    raw_sent = [dict(row) for row in c.fetchall()]

                    c.execute("SELECT ville FROM identity_cards WHERE profile_id = ?", (pid,))
                    my_card = c.fetchone()
                    my_ville = my_card["ville"] if my_card else ""

                    received = []
                    for r in raw_received:
                        dist = calculate_distance_km(my_ville, r.get("sender_ville", ""))
                        r["distance_km"] = dist
                        try:
                            r["proposed_classes"] = json.loads(r["proposed_classes"]) if r["proposed_classes"] != "ALL" else "ALL"
                            r["validated_classes"] = json.loads(r["validated_classes"]) if r["validated_classes"] != "ALL" else "ALL"
                        except Exception:
                            pass
                        r["proposed_restitution"] = _parse_restitution_field(r.get("proposed_restitution"))
                        r["validated_restitution"] = _parse_restitution_field(r.get("validated_restitution"))
                        prop_ai_map = _parse_class_bool_map(r.get("proposed_ai_classes"))
                        val_ai_map = _parse_class_bool_map(r.get("validated_ai_classes"))
                        prop_priv_map = _parse_class_bool_map(r.get("proposed_private_classes"))
                        val_priv_map = _parse_class_bool_map(r.get("validated_private_classes"))
                        r["proposed_ai_classes"] = prop_ai_map
                        r["validated_ai_classes"] = val_ai_map
                        r["proposed_private_classes"] = prop_priv_map
                        r["validated_private_classes"] = val_priv_map

                        s_ai = 1 if r.get("sender_allow_ai") is None else int(r.get("sender_allow_ai"))
                        r_ai = 1 if r.get("receiver_allow_ai") is None else int(r.get("receiver_allow_ai"))
                        r["sender_allow_ai"] = s_ai
                        r["receiver_allow_ai"] = r_ai
                        r["partner_allows_ai"] = bool(s_ai)
                        r["i_allow_ai"] = bool(r_ai) and (any(val_ai_map.values()) if val_ai_map else True)
                        val_cl_list = [1, 2, 3, 4, 5, 9] if r["validated_classes"] == "ALL" else (r["validated_classes"] if isinstance(r["validated_classes"], list) else [1, 2])
                        _cl_int = lambda x: int(str(x).split(":")[-1])
                        r["partner_ai_classes"] = sorted(set(_cl_int(cl) for cl in val_cl_list)) if r["partner_allows_ai"] else []
                        r["i_allow_ai_classes"] = sorted(set(_cl_int(cl) for cl in val_cl_list if val_ai_map.get(str(cl), False))) if val_ai_map else (sorted(set(_cl_int(cl) for cl in val_cl_list)) if r["i_allow_ai"] else [])
                        r["i_allow_private_classes"] = sorted(set(_cl_int(cl) for cl in val_cl_list if val_priv_map.get(str(cl), False)))
                        r["partner_private_classes"] = []
                        if r["status"] == "accepted":
                            if r.get("result_json"):
                                try:
                                    r["affinity_result"] = json.loads(r["result_json"])
                                    r["score_global"] = r["affinity_result"].get("score_global", 0)
                                except Exception:
                                    pass
                            if "affinity_result" not in r:
                                try:
                                    aff = calculate_affinity(r["sender_id"], r["receiver_id"], r["validated_classes"], r["validated_restitution"])
                                    r["score_global"] = aff.get("score_global", 0)
                                    r["affinity_result"] = aff
                                except Exception:
                                    pass
                            if "affinity_result" in r and r["affinity_result"]:
                                r["affinity_result"] = _mask_affinity_private_answers(r["affinity_result"], pid, r["sender_id"], r["receiver_id"], val_priv_map, c=c)
                        received.append(r)

                    sent = []
                    for s in raw_sent:
                        dist = calculate_distance_km(my_ville, s.get("receiver_ville", ""))
                        s["distance_km"] = dist
                        try:
                            s["proposed_classes"] = json.loads(s["proposed_classes"]) if s["proposed_classes"] != "ALL" else "ALL"
                            s["validated_classes"] = json.loads(s["validated_classes"]) if s["validated_classes"] != "ALL" else "ALL"
                        except Exception:
                            pass
                        s["proposed_restitution"] = _parse_restitution_field(s.get("proposed_restitution"))
                        s["validated_restitution"] = _parse_restitution_field(s.get("validated_restitution"))
                        prop_ai_map = _parse_class_bool_map(s.get("proposed_ai_classes"))
                        val_ai_map = _parse_class_bool_map(s.get("validated_ai_classes"))
                        prop_priv_map = _parse_class_bool_map(s.get("proposed_private_classes"))
                        val_priv_map = _parse_class_bool_map(s.get("validated_private_classes"))
                        s["proposed_ai_classes"] = prop_ai_map
                        s["validated_ai_classes"] = val_ai_map
                        s["proposed_private_classes"] = prop_priv_map
                        s["validated_private_classes"] = val_priv_map

                        s_ai = 1 if s.get("sender_allow_ai") is None else int(s.get("sender_allow_ai"))
                        r_ai = 1 if s.get("receiver_allow_ai") is None else int(s.get("receiver_allow_ai"))
                        s["sender_allow_ai"] = s_ai
                        s["receiver_allow_ai"] = r_ai
                        val_cl_list = [1, 2, 3, 4, 5, 9] if s["validated_classes"] == "ALL" else (s["validated_classes"] if isinstance(s["validated_classes"], list) else [1, 2])
                        _cl_int = lambda x: int(str(x).split(":")[-1])
                        if val_ai_map:
                            s["partner_ai_classes"] = sorted(set(_cl_int(cl) for cl in val_cl_list if val_ai_map.get(str(cl), False))) if r_ai else []
                            s["partner_allows_ai"] = bool(r_ai) and len(s["partner_ai_classes"]) > 0
                        else:
                            s["partner_allows_ai"] = bool(r_ai)
                            s["partner_ai_classes"] = sorted(set(_cl_int(cl) for cl in val_cl_list)) if r_ai else []
                        s["partner_private_classes"] = sorted(set(_cl_int(cl) for cl in val_cl_list if val_priv_map.get(str(cl), False)))
                        s["i_allow_ai"] = bool(s_ai)
                        s["i_allow_ai_classes"] = sorted(set(_cl_int(cl) for cl in val_cl_list)) if s_ai else []
                        s["i_allow_private_classes"] = []
                        if s["status"] == "accepted":
                            if s.get("result_json"):
                                try:
                                    s["affinity_result"] = json.loads(s["result_json"])
                                    s["score_global"] = s["affinity_result"].get("score_global", 0)
                                except Exception:
                                    pass
                            if "affinity_result" not in s:
                                try:
                                    aff = calculate_affinity(s["sender_id"], s["receiver_id"], s["validated_classes"], s["validated_restitution"])
                                    s["score_global"] = aff.get("score_global", 0)
                                    s["affinity_result"] = aff
                                except Exception:
                                    pass
                            if "affinity_result" in s and s["affinity_result"]:
                                s["affinity_result"] = _mask_affinity_private_answers(s["affinity_result"], pid, s["sender_id"], s["receiver_id"], val_priv_map, c=c)
                        sent.append(s)

                    conn.close()
                    return self._send_json({"received": received, "sent": sent})

            # --- Historique des matchs acceptés entre deux abonnés ---
            elif path == "/api/match-requests/eligibility":
                qs_p = urllib.parse.parse_qs(parsed.query)
                p1_q = qs_p.get("p1", [None])[0]
                p2_q = qs_p.get("p2", [None])[0]
                if not p1_q or not p2_q:
                    conn.close()
                    return self._send_json({"error": "p1 et p2 requis."}, 400)
                elig = compute_category_completion_eligibility(c, int(p1_q), int(p2_q), min_pct=50.0)
                conn.close()
                return self._send_json(elig)

            elif path == "/api/match-requests/history":
                query_params = urllib.parse.parse_qs(parsed.query)
                p1_param = query_params.get("p1", [None])[0]
                p2_param = query_params.get("p2", [None])[0]
                if not p1_param or not p2_param:
                    conn.close()
                    return self._send_json({"error": "Paramètres p1 et p2 requis"}, 400)
                try:
                    p1_id = int(p1_param)
                    p2_id = int(p2_param)
                except ValueError:
                    conn.close()
                    return self._send_json({"error": "Paramètres p1 et p2 doivent être des entiers"}, 400)

                c.execute("""
                    SELECT mr.*, 
                           p1.pseudo as sender_pseudo, p1.avatar as sender_avatar,
                           p2.pseudo as receiver_pseudo, p2.avatar as receiver_avatar,
                           i1.ville as sender_ville, i2.ville as receiver_ville
                    FROM match_requests mr
                    JOIN profiles p1 ON mr.sender_id = p1.id
                    JOIN profiles p2 ON mr.receiver_id = p2.id
                    LEFT JOIN identity_cards i1 ON mr.sender_id = i1.profile_id
                    LEFT JOIN identity_cards i2 ON mr.receiver_id = i2.profile_id
                    WHERE ((mr.sender_id = ? AND mr.receiver_id = ?) OR (mr.sender_id = ? AND mr.receiver_id = ?))
                      AND mr.status = 'accepted'
                    ORDER BY COALESCE(mr.responded_at, mr.created_at) DESC
                """, (p1_id, p2_id, p2_id, p1_id))
                raw_matches = [dict(row) for row in c.fetchall()]
                matches_history = []
                for m in raw_matches:
                    dist = calculate_distance_km(m.get("sender_ville") or "", m.get("receiver_ville") or "")
                    m["distance_km"] = dist
                    try:
                        m["proposed_classes"] = json.loads(m["proposed_classes"]) if m["proposed_classes"] != "ALL" else "ALL"
                        m["validated_classes"] = json.loads(m["validated_classes"]) if m["validated_classes"] != "ALL" else "ALL"
                    except Exception:
                        pass
                    m["proposed_restitution"] = _parse_restitution_field(m.get("proposed_restitution"))
                    m["validated_restitution"] = _parse_restitution_field(m.get("validated_restitution"))

                    if m.get("result_json"):
                        try:
                            m["affinity_result"] = json.loads(m["result_json"])
                            m["score_global"] = m["affinity_result"].get("score_global", 0)
                        except Exception:
                            pass
                    if "affinity_result" not in m:
                        try:
                            aff = calculate_affinity(m["sender_id"], m["receiver_id"], m["validated_classes"], m["validated_restitution"])
                            m["score_global"] = aff.get("score_global", 0)
                            m["affinity_result"] = aff
                        except Exception:
                            pass
                    matches_history.append(m)

                conn.close()
                return self._send_json({"matches": matches_history, "total": len(matches_history)})

            # --- Calcul Distance entre Villes ---
            elif path == "/api/distance":
                query_params = urllib.parse.parse_qs(parsed.query)
                c1 = query_params.get("ville1", [""])[0]
                c2 = query_params.get("ville2", [""])[0]
                dist = calculate_distance_km(c1, c2)
                conn.close()
                return self._send_json({"ville1": c1, "ville2": c2, "distance_km": dist})

            # --- Diagnostic Préalable : Compatibilité Identité (Moi & L'Autre) ---
            elif path == "/api/affinity/identity-compatibility":
                query_params = urllib.parse.parse_qs(parsed.query)
                p1_param = query_params.get("p1", [None])[0]
                p2_param = query_params.get("p2", [None])[0]
                if not p1_param or not p2_param:
                    conn.close()
                    return self._send_json({"error": "Paramètres p1 et p2 requis"}, 400)
                try:
                    p1_id = int(p1_param)
                    p2_id = int(p2_param)
                except ValueError:
                    conn.close()
                    return self._send_json({"error": "Paramètres p1 et p2 doivent être des entiers"}, 400)

                compat_res = evaluate_identity_compatibility(p1_id, p2_id, conn)
                conn.close()
                return self._send_json(compat_res)

            # --- Jeux / Packs ---
            elif path == "/api/packs":
                c.execute("SELECT * FROM question_packs ORDER BY id ASC")
                packs = [dict(row) for row in c.fetchall()]
                conn.close()
                return self._send_json({"packs": packs})

            # --- Questions proposées IA (Mes Affinités & Simulateur) ---
            elif path == "/api/ai-suggested-questions":
                cur_u = self.get_current_user()
                is_admin_req = bool(cur_u and cur_u.get("role") == "admin")
                q_params = urllib.parse.parse_qs(parsed.query)
                include_inactive = is_admin_req and (q_params.get("all", ["0"])[0] == "1")
                if include_inactive:
                    c.execute("SELECT * FROM ai_suggested_questions ORDER BY sort_order ASC, id ASC")
                else:
                    c.execute("SELECT * FROM ai_suggested_questions WHERE is_active = 1 ORDER BY sort_order ASC, id ASC")
                rows = [dict(r) for r in c.fetchall()]
                conn.close()
                return self._send_json({"items": rows})

            # --- Paramètres de sécurité & session (Administrateur) ---
            elif path == "/api/admin/security-settings":
                cur_u = self.get_current_user()
                if not cur_u or cur_u.get("role") != "admin":
                    conn.close()
                    return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
                timeout_min = get_inactivity_timeout_minutes(conn)
                is_prod_req = self._is_production_request()
                conn.close()
                return self._send_json({
                    "ok": True,
                    "env": APP_ENV,
                    "is_production": is_prod_req,
                    "inactivity_timeout_minutes": timeout_min,
                    "inactivity_timeout_active": bool(is_prod_req and timeout_min > 0),
                    "default_timeout_minutes": DEFAULT_INACTIVITY_TIMEOUT_MINUTES
                })

            # --- Configuration IA (Administrateur) ---
            elif path == "/api/admin/ai-config":
                cur_u = self.get_current_user()
                if not cur_u or cur_u.get("role") != "admin":
                    conn.close()
                    return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
                conn.close()
                db_cfg = _load_app_settings_map("ai_")
                rt = _resolve_ai_runtime_config()
                providers_out = []
                for pid_key in ("affinity-local", "gemini", "openai", "anthropic", "mistral", "groq"):
                    meta = _AI_PROVIDERS_CATALOG[pid_key]
                    db_k = (db_cfg.get(f"ai_api_key_{pid_key}") or "").strip()
                    env_k = os.environ.get(meta["env_key"], "").strip() if meta.get("env_key") else ""
                    db_m = _normalize_provider_model(pid_key, db_cfg.get(f"ai_model_{pid_key}") or "")
                    env_m = _normalize_provider_model(pid_key, os.environ.get(meta["env_model"], "") if meta.get("env_model") else "")
                    providers_out.append({
                        "id": pid_key,
                        "label": meta["label"],
                        "description": meta["description"],
                        "requires_key": meta["requires_key"],
                        "default_model": meta["default_model"],
                        "models": meta["models"],
                        "current_model": db_m or env_m or meta["default_model"],
                        "has_db_key": bool(db_k),
                        "masked_db_key": _mask_secret_value(db_k),
                        "has_env_key": bool(env_k),
                        "masked_env_key": _mask_secret_value(env_k),
                        "env_var_name": meta.get("env_key") or ""
                    })
                return self._send_json({
                    "ok": True,
                    "env": APP_ENV,
                    "is_persistent_disk": DB_PATH != SEED_DB_PATH,
                    "ai_provider": (db_cfg.get("ai_provider") or os.environ.get("AI_PROVIDER") or "auto").strip().lower(),
                    "active_provider": rt["provider"],
                    "active_engine": rt["engine_code"],
                    "active_engine_label": rt["engine_label"],
                    "active_source": rt["source"],
                    "providers": providers_out
                })

            # --- Sauvegardes de sécurité locales ---
            elif path == "/api/admin/backups":
                conn.close()
                backup_dir = os.path.join(BASE_DIR, "backups")
                backups = []
                if os.path.exists(backup_dir):
                    for f in sorted(os.listdir(backup_dir), reverse=True):
                        if f.startswith("affinity_backup_") and f.endswith(".db"):
                            fp = os.path.join(backup_dir, f)
                            backups.append({
                                "filename": f,
                                "size_bytes": os.path.getsize(fp),
                                "created_at": datetime.fromtimestamp(os.path.getctime(fp)).strftime("%Y-%m-%d %H:%M:%S")
                            })
                return self._send_json({"backups": backups, "total": len(backups)})

            # --- Supervision des échanges de questions IA entre membres (Horodaté) ---
            elif path == "/api/admin/affinity/exchanges":
                cur_u = self.get_current_user()
                if not cur_u or cur_u.get("role") != "admin":
                    conn.close()
                    return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)

                qs_params = urllib.parse.parse_qs(parsed.query)
                member_id_raw = qs_params.get("member_id", [""])[0].strip()
                partner_id_raw = qs_params.get("partner_id", [""])[0].strip()
                direction = (qs_params.get("direction", ["all"])[0] or "all").strip().lower()
                source_type = (qs_params.get("source_type", ["all"])[0] or "all").strip().lower()
                date_from = qs_params.get("date_from", [""])[0].strip()
                date_to = qs_params.get("date_to", [""])[0].strip()
                search_q = qs_params.get("q", [""])[0].strip().lower()

                conditions = ["1=1"]
                params = []

                if member_id_raw.isdigit():
                    m_id = int(member_id_raw)
                    if direction == "as_asker":
                        conditions.append("e.asker_id = ?")
                        params.append(m_id)
                    elif direction == "as_target":
                        conditions.append("e.target_id = ?")
                        params.append(m_id)
                    else:
                        conditions.append("(e.asker_id = ? OR e.target_id = ?)")
                        params.extend([m_id, m_id])

                if partner_id_raw.isdigit():
                    p_id = int(partner_id_raw)
                    if member_id_raw.isdigit():
                        m_id = int(member_id_raw)
                        if direction == "as_asker":
                            conditions.append("e.target_id = ?")
                            params.append(p_id)
                        elif direction == "as_target":
                            conditions.append("e.asker_id = ?")
                            params.append(p_id)
                        else:
                            conditions.append("((e.asker_id = ? AND e.target_id = ?) OR (e.asker_id = ? AND e.target_id = ?))")
                            params.extend([m_id, p_id, p_id, m_id])
                    else:
                        conditions.append("(e.asker_id = ? OR e.target_id = ?)")
                        params.extend([p_id, p_id])

                if source_type == "subscriber":
                    conditions.append("COALESCE(e.is_admin_sim, 0) = 0")
                elif source_type == "admin_sim":
                    conditions.append("COALESCE(e.is_admin_sim, 0) = 1")

                if date_from:
                    conditions.append("date(e.created_at) >= date(?)")
                    params.append(date_from)
                if date_to:
                    conditions.append("date(e.created_at) <= date(?)")
                    params.append(date_to)
                if search_q:
                    conditions.append("(LOWER(e.question) LIKE ? OR LOWER(e.answer) LIKE ? OR LOWER(pa.pseudo) LIKE ? OR LOWER(pt.pseudo) LIKE ?)")
                    like_pat = f"%{search_q}%"
                    params.extend([like_pat, like_pat, like_pat, like_pat])

                where_sql = " AND ".join(conditions)
                c.execute(f"""
                    SELECT e.id, e.asker_id, e.target_id, e.match_id, e.is_admin_sim, e.admin_id,
                           e.question, e.answer, e.engine, e.detail_json, e.scope_json, e.created_at,
                           pa.pseudo AS asker_pseudo, pa.code_profil AS asker_code, pa.role AS asker_role, COALESCE(pa.is_ai, 0) AS asker_is_ai,
                           pt.pseudo AS target_pseudo, pt.code_profil AS target_code, pt.role AS target_role, COALESCE(pt.is_ai, 0) AS target_is_ai,
                           padm.pseudo AS admin_pseudo
                    FROM affinity_ai_exchanges e
                    LEFT JOIN profiles pa ON pa.id = e.asker_id
                    LEFT JOIN profiles pt ON pt.id = e.target_id
                    LEFT JOIN profiles padm ON padm.id = e.admin_id
                    WHERE {where_sql}
                    ORDER BY e.created_at DESC, e.id DESC
                    LIMIT 400
                """, tuple(params))

                exchanges = []
                for row in c.fetchall():
                    item = dict(row)
                    detail_parsed = {}
                    if item.get("detail_json"):
                        try:
                            detail_parsed = json.loads(item["detail_json"])
                        except Exception:
                            detail_parsed = {}
                    scope_parsed = {}
                    if item.get("scope_json"):
                        try:
                            scope_parsed = json.loads(item["scope_json"])
                        except Exception:
                            scope_parsed = {}
                    item["detail_answered"] = detail_parsed.get("detail_answered", [])
                    item["detail_unanswered"] = detail_parsed.get("detail_unanswered", [])
                    item["detail_unanswered_total"] = detail_parsed.get("detail_unanswered_total", 0)
                    item["comparator_pseudo"] = detail_parsed.get("comparator_pseudo") or item.get("asker_pseudo") or "Demandeur"
                    item["has_comparator"] = detail_parsed.get("has_comparator", True)
                    item["scope_summary"] = scope_parsed
                    item.pop("detail_json", None)
                    item.pop("scope_json", None)
                    exchanges.append(item)

                # Compteurs globaux par membre (tous échanges confondus pour alimenter les sélecteurs)
                c.execute("""
                    SELECT p.id, p.pseudo, p.code_profil, p.role, COALESCE(p.is_ai, 0) AS is_ai,
                           SUM(CASE WHEN e.asker_id = p.id THEN 1 ELSE 0 END) AS asked_count,
                           SUM(CASE WHEN e.target_id = p.id THEN 1 ELSE 0 END) AS received_count,
                           COUNT(DISTINCT e.id) AS total_count
                    FROM profiles p
                    LEFT JOIN affinity_ai_exchanges e ON (e.asker_id = p.id OR e.target_id = p.id)
                    WHERE p.role IN ('subscriber', 'guest')
                    GROUP BY p.id
                    ORDER BY total_count DESC, p.pseudo ASC
                """)
                members_summary = [dict(r) for r in c.fetchall()]
                conn.close()
                return self._send_json({
                    "exchanges": exchanges,
                    "total": len(exchanges),
                    "members_summary": members_summary
                })

            # --- Historique réel des calculs d'affinités demandés par l'administrateur ---
            elif path == "/api/admin/match-history":
                c.execute("""
                    SELECT h.id, h.requester_id, h.profile1_id, h.profile2_id,
                           h.p1_pseudo, h.p2_pseudo, h.score_global, h.total_questions_communes,
                           h.identity_compat_level, h.identity_compat_score, h.distance_km,
                           h.created_at, h.result_json,
                           p1.avatar as p1_avatar, p1.code_profil as p1_code, p1.role as p1_role,
                           p2.avatar as p2_avatar, p2.code_profil as p2_code, p2.role as p2_role
                    FROM admin_match_history h
                    LEFT JOIN profiles p1 ON h.profile1_id = p1.id
                    LEFT JOIN profiles p2 ON h.profile2_id = p2.id
                    ORDER BY h.created_at DESC
                """)
                history_rows = []
                for row in c.fetchall():
                    item = dict(row)
                    history_rows.append(item)
                conn.close()
                return self._send_json({"history": history_rows, "total": len(history_rows)})

            # --- Supervision des demandes de match entre abonnés ---
            elif path == "/api/admin/subscriber-match-requests":
                c.execute("""
                    SELECT mr.*, 
                           p1.pseudo as sender_pseudo, p1.avatar as sender_avatar, p1.role as sender_role, p1.code_profil as sender_code,
                           p2.pseudo as receiver_pseudo, p2.avatar as receiver_avatar, p2.role as receiver_role, p2.code_profil as receiver_code,
                           i1.ville as sender_ville, i2.ville as receiver_ville
                    FROM match_requests mr
                    JOIN profiles p1 ON mr.sender_id = p1.id
                    JOIN profiles p2 ON mr.receiver_id = p2.id
                    LEFT JOIN identity_cards i1 ON mr.sender_id = i1.profile_id
                    LEFT JOIN identity_cards i2 ON mr.receiver_id = i2.profile_id
                    ORDER BY mr.created_at DESC
                """)
                raw_reqs = [dict(row) for row in c.fetchall()]
                requests_list = []
                for req in raw_reqs:
                    dist = calculate_distance_km(req.get("sender_ville") or "", req.get("receiver_ville") or "")
                    req["distance_km"] = dist
                    req["proposed_restitution"] = _parse_restitution_field(req.get("proposed_restitution"))
                    req["validated_restitution"] = _parse_restitution_field(req.get("validated_restitution"))
                    req["proposed_ai_classes"] = _parse_class_bool_map(req.get("proposed_ai_classes"))
                    req["validated_ai_classes"] = _parse_class_bool_map(req.get("validated_ai_classes"))
                    req["proposed_private_classes"] = _parse_class_bool_map(req.get("proposed_private_classes"))
                    req["validated_private_classes"] = _parse_class_bool_map(req.get("validated_private_classes"))
                    if req["status"] == "accepted":
                        if req.get("result_json"):
                            try:
                                req["affinity_result"] = json.loads(req["result_json"])
                                req["score_global"] = req["affinity_result"].get("score_global", 0)
                            except Exception:
                                pass
                        if "affinity_result" not in req or not req["affinity_result"]:
                            try:
                                aff = calculate_affinity(req["sender_id"], req["receiver_id"], req.get("validated_classes"), req.get("validated_restitution", "percentage"))
                                req["score_global"] = aff.get("score_global", 0)
                                req["affinity_result"] = aff
                            except Exception:
                                req["score_global"] = None
                    else:
                        req["score_global"] = None
                    requests_list.append(req)
                conn.close()
                return self._send_json({"requests": requests_list, "total": len(requests_list)})

            # --- Historique complet des réponses et modifications utilisateurs (Audit Admin) ---
            elif path in ("/api/admin/user-actions-history", "/api/admin/answers-history"):
                curr_user = self.get_current_user()
                if curr_user and curr_user.get("role") != "admin":
                    conn.close()
                    return self._send_json({"error": "Consultation réservée aux administrateurs."}, 403)

                query_params = urllib.parse.parse_qs(parsed.query)
                filter_pseudo = query_params.get("pseudo", [None])[0]
                filter_profile_id = query_params.get("profile_id", [None])[0]
                filter_date_from = query_params.get("date_from", [None])[0]
                filter_date_to = query_params.get("date_to", [None])[0]
                filter_category = query_params.get("category", [None])[0]
                filter_action_type = query_params.get("action_type", [None])[0]
                if path == "/api/admin/answers-history" and (not filter_action_type or filter_action_type == "all"):
                    filter_action_type = "ALL_ANSWERS"
                filter_search = query_params.get("search", [None])[0]
                limit_val = min(int(query_params.get("limit", [100])[0]), 1000)
                offset_val = max(int(query_params.get("offset", [0])[0]), 0)

                conditions = ["1=1"]
                params = []

                if filter_pseudo and filter_pseudo.strip() and filter_pseudo.strip().lower() not in ("all", "tous"):
                    conditions.append("(LOWER(h.pseudo) LIKE ? OR LOWER(p.pseudo) LIKE ? OR LOWER(p.code_profil) LIKE ?)")
                    p_term = f"%{filter_pseudo.strip().lower()}%"
                    params.extend([p_term, p_term, p_term])

                if filter_profile_id and filter_profile_id.strip() and filter_profile_id.strip().isdigit():
                    conditions.append("h.profile_id = ?")
                    params.append(int(filter_profile_id.strip()))

                if filter_date_from and filter_date_from.strip():
                    df = filter_date_from.strip()
                    if len(df) == 10:
                        conditions.append("substr(h.created_at, 1, 10) >= ?")
                        params.append(df)
                    else:
                        conditions.append("h.created_at >= ?")
                        params.append(df)

                if filter_date_to and filter_date_to.strip():
                    dt = filter_date_to.strip()
                    if len(dt) == 10:
                        conditions.append("substr(h.created_at, 1, 10) <= ?")
                        params.append(dt)
                    else:
                        conditions.append("h.created_at <= ?")
                        params.append(dt)

                filter_nature = query_params.get("nature", [None])[0]
                if not filter_nature and filter_category:
                    if filter_category.strip().lower() in ("reponse", "1ère saisie", "first_entry"):
                        filter_nature = "1ère saisie"
                    elif filter_category.strip().lower() in ("modification", "modif", "update"):
                        filter_nature = "Modification"

                if filter_nature and filter_nature.strip() and filter_nature.strip().lower() not in ("all", "toutes", "tout"):
                    fn_low = filter_nature.strip().lower()
                    if "connex" in fn_low or "login" in fn_low:
                        conditions.append("(h.action_category = 'connexion' OR h.action_type = 'USER_LOGIN')")
                    else:
                        n_val = "1ère saisie" if ("1" in fn_low or "rep" in fn_low) else "Modification"
                        c_val = "reponse" if n_val == "1ère saisie" else "modification"
                        conditions.append("(h.nature = ? OR (h.nature IS NULL AND h.action_category = ?))")
                        params.extend([n_val, c_val])
                elif filter_category and filter_category.strip() and filter_category.strip().lower() not in ("all", "toutes"):
                    conditions.append("h.action_category = ?")
                    params.append(filter_category.strip().lower())

                if filter_action_type and filter_action_type.strip() and filter_action_type.strip().lower() not in ("all", "tous"):
                    at_val = filter_action_type.strip()
                    if at_val == "ALL_ANSWERS":
                        conditions.append("h.action_type IN ('QUESTION_ANSWER', 'IDENTITY_SELF', 'IDENTITY_PARTNER')")
                    elif at_val == "ALL_QUESTION_BANK":
                        conditions.append("h.action_type IN ('QUESTION_BANK_CREATE', 'QUESTION_BANK_UPDATE', 'QUESTION_BANK_DELETE', 'QUESTION_BANK_ATTACH', 'QUESTION_BANK_VALIDATE', 'QUESTION_BANK_RESTORE')")
                    else:
                        conditions.append("h.action_type = ?")
                        params.append(at_val)

                if filter_search and filter_search.strip():
                    s_term = f"%{filter_search.strip().lower()}%"
                    conditions.append("(LOWER(h.summary) LIKE ? OR LOWER(h.target_label) LIKE ? OR LOWER(h.details_json) LIKE ?)")
                    params.extend([s_term, s_term, s_term])

                where_clause = " AND ".join(conditions)

                # Nombre total d'enregistrements filtrés
                c.execute(f"""
                    SELECT COUNT(*) as cnt 
                    FROM user_actions_history h
                    LEFT JOIN profiles p ON h.profile_id = p.id
                    WHERE {where_clause}
                """, tuple(params))
                filtered_total = c.fetchone()["cnt"]

                # Récupération des données paginées
                sql_items = f"""
                    SELECT h.id, h.profile_id, h.pseudo, h.action_category, h.action_type,
                           COALESCE(h.nature, CASE WHEN h.action_category = 'modification' THEN 'Modification' ELSE '1ère saisie' END) as nature,
                           h.target_id, h.target_label, h.summary, h.details_json, h.created_at,
                           p.avatar, p.code_profil, p.role, COALESCE(p.is_ai, 0) as is_ai
                    FROM user_actions_history h
                    LEFT JOIN profiles p ON h.profile_id = p.id
                    WHERE {where_clause}
                    ORDER BY h.created_at DESC, h.id DESC
                    LIMIT ? OFFSET ?
                """
                c.execute(sql_items, tuple(params) + (limit_val, offset_val))
                items = [dict(r) for r in c.fetchall()]

                # Statistiques globales
                c.execute("SELECT COUNT(*) as nb_total FROM user_actions_history")
                total_all = c.fetchone()["nb_total"]
                c.execute("SELECT COUNT(*) as nb_rep FROM user_actions_history WHERE nature = '1ère saisie' OR (nature IS NULL AND action_category = 'reponse')")
                total_rep = c.fetchone()["nb_rep"]
                c.execute("SELECT COUNT(*) as nb_mod FROM user_actions_history WHERE nature = 'Modification' OR (nature IS NULL AND action_category = 'modification')")
                total_mod = c.fetchone()["nb_mod"]
                c.execute("SELECT COUNT(*) as nb_conn FROM connection_history")
                total_conn = c.fetchone()["nb_conn"]
                c.execute("SELECT COUNT(DISTINCT profile_id) as nb_u FROM user_actions_history")
                total_users = c.fetchone()["nb_u"]

                # Liste des utilisateurs distincts pour le sélecteur
                c.execute("""
                    SELECT DISTINCT h.profile_id, h.pseudo, p.code_profil, p.role, p.avatar, COUNT(*) as actions_count
                    FROM user_actions_history h
                    LEFT JOIN profiles p ON h.profile_id = p.id
                    GROUP BY h.profile_id, h.pseudo
                    ORDER BY h.pseudo COLLATE NOCASE ASC
                """)
                users_list = [dict(r) for r in c.fetchall()]

                conn.close()
                return self._send_json({
                    "items": items,
                    "total_count": total_all,
                    "filtered_count": filtered_total,
                    "limit": limit_val,
                    "offset": offset_val,
                    "stats": {
                        "total_actions": total_all,
                        "total_reponses": total_rep,
                        "total_modifications": total_mod,
                        "total_connexions": total_conn,
                        "active_users_count": total_users
                    },
                    "users": users_list
                })

            # --- Historique dédié des connexions (Admin) ---
            elif path == "/api/admin/connection-history":
                curr_user = self.get_current_user()
                if curr_user and curr_user.get("role") != "admin":
                    conn.close()
                    return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
                query_params = urllib.parse.parse_qs(parsed.query)
                pid_q = query_params.get("profile_id", [None])[0]
                limit_val = min(200, max(1, int(query_params.get("limit", ["50"])[0])))
                offset_val = max(0, int(query_params.get("offset", ["0"])[0]))
                cond = "WHERE ch.profile_id = ?" if (pid_q and str(pid_q).isdigit()) else ""
                p_args = (int(pid_q),) if cond else ()
                c.execute(f"""
                    SELECT ch.id, ch.profile_id, ch.pseudo, ch.role, ch.login_method, ch.ip_address, ch.user_agent, ch.connected_at,
                           p.code_profil, COALESCE(p.is_ai, 0) as is_ai, p.last_login_at
                    FROM connection_history ch
                    LEFT JOIN profiles p ON ch.profile_id = p.id
                    {cond}
                    ORDER BY ch.connected_at DESC, ch.id DESC
                    LIMIT ? OFFSET ?
                """, p_args + (limit_val, offset_val))
                rows_ch = [dict(r) for r in c.fetchall()]
                c.execute(f"SELECT COUNT(*) as cnt FROM connection_history ch {cond}", p_args)
                total_ch = c.fetchone()["cnt"]
                conn.close()
                return self._send_json({"items": rows_ch, "total": total_ch})

            # --- Export CSV de l'historique filtré ---
            elif path == "/api/admin/user-actions-history/export":
                curr_user = self.get_current_user()
                if curr_user and curr_user.get("role") != "admin":
                    conn.close()
                    return self._send_json({"error": "Export réservé aux administrateurs."}, 403)

                query_params = urllib.parse.parse_qs(parsed.query)
                filter_pseudo = query_params.get("pseudo", [None])[0]
                filter_date_from = query_params.get("date_from", [None])[0]
                filter_date_to = query_params.get("date_to", [None])[0]
                filter_category = query_params.get("category", [None])[0]
                filter_action_type = query_params.get("action_type", [None])[0]
                filter_search = query_params.get("search", [None])[0]

                conditions = ["1=1"]
                params = []

                if filter_pseudo and filter_pseudo.strip() and filter_pseudo.strip().lower() not in ("all", "tous"):
                    conditions.append("(LOWER(h.pseudo) LIKE ? OR LOWER(p.pseudo) LIKE ? OR LOWER(p.code_profil) LIKE ?)")
                    p_term = f"%{filter_pseudo.strip().lower()}%"
                    params.extend([p_term, p_term, p_term])

                if filter_date_from and filter_date_from.strip():
                    df = filter_date_from.strip()
                    if len(df) == 10:
                        conditions.append("substr(h.created_at, 1, 10) >= ?")
                        params.append(df)
                    else:
                        conditions.append("h.created_at >= ?")
                        params.append(df)

                if filter_date_to and filter_date_to.strip():
                    dt = filter_date_to.strip()
                    if len(dt) == 10:
                        conditions.append("substr(h.created_at, 1, 10) <= ?")
                        params.append(dt)
                    else:
                        conditions.append("h.created_at <= ?")
                        params.append(dt)

                if filter_category and filter_category.strip() and filter_category.strip().lower() not in ("all", "toutes"):
                    conditions.append("h.action_category = ?")
                    params.append(filter_category.strip().lower())

                if filter_action_type and filter_action_type.strip() and filter_action_type.strip().lower() not in ("all", "tous"):
                    at_val = filter_action_type.strip()
                    if at_val == "ALL_ANSWERS":
                        conditions.append("h.action_type IN ('QUESTION_ANSWER', 'IDENTITY_SELF', 'IDENTITY_PARTNER')")
                    elif at_val == "ALL_QUESTION_BANK":
                        conditions.append("h.action_type IN ('QUESTION_BANK_CREATE', 'QUESTION_BANK_UPDATE', 'QUESTION_BANK_DELETE', 'QUESTION_BANK_ATTACH', 'QUESTION_BANK_VALIDATE', 'QUESTION_BANK_RESTORE')")
                    else:
                        conditions.append("h.action_type = ?")
                        params.append(at_val)

                if filter_search and filter_search.strip():
                    s_term = f"%{filter_search.strip().lower()}%"
                    conditions.append("(LOWER(h.summary) LIKE ? OR LOWER(h.target_label) LIKE ?)")
                    params.extend([s_term, s_term])

                where_clause = " AND ".join(conditions)

                c.execute(f"""
                    SELECT h.id, h.created_at, h.pseudo, p.code_profil, p.role,
                           h.action_category, h.action_type,
                           COALESCE(h.nature, CASE WHEN h.action_category = 'modification' THEN 'Modification' ELSE '1ère saisie' END) as nature,
                           h.target_label, h.summary, h.details_json
                    FROM user_actions_history h
                    LEFT JOIN profiles p ON h.profile_id = p.id
                    WHERE {where_clause}
                    ORDER BY h.created_at DESC, h.id DESC
                    LIMIT 5000
                """, tuple(params))
                rows = c.fetchall()
                conn.close()

                # Construction du CSV avec BOM UTF-8 pour Excel
                import io, csv
                output = io.StringIO()
                output.write('\ufeff') # UTF-8 BOM
                writer = csv.writer(output, delimiter=';', quoting=csv.QUOTE_MINIMAL)
                writer.writerow([
                    "ID", "Date et Heure", "Pseudo", "Code Profil", "Rôle",
                    "Nature", "Type d'Action", "Question / Cible", "Résumé de l'Action", "Détails Techniques"
                ])
                for r in rows:
                    nat_fr = r["nature"] if "nature" in r.keys() and r["nature"] else ("Modification" if r["action_category"] == "modification" else "1ère saisie")
                    writer.writerow([
                        r["id"],
                        r["created_at"],
                        r["pseudo"] or "",
                        r["code_profil"] or "",
                        r["role"] or "",
                        nat_fr,
                        r["action_type"] or "",
                        r["target_label"] or "",
                        r["summary"] or "",
                        r["details_json"] or ""
                    ])

                csv_content = output.getvalue().encode('utf-8')
                self.send_response(200)
                self.send_header("Content-Type", "text/csv; charset=utf-8")
                self.send_header("Content-Disposition", f"attachment; filename=\"historique_actions_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv\"")
                self.send_header("Content-Length", str(len(csv_content)))
                self.send_header("Access-Control-Allow-Origin", "*")
                self.end_headers()
                self.wfile.write(csv_content)
                return

            # --- Questions et sous-questions liées ---
            elif path.startswith("/api/questions/") and path.endswith("/subquestions"):
                qid = int(path.split("/")[3])
                c.execute("""
                    SELECT q.*, p.nom as pack_nom,
                           parent.texte as parent_texte,
                           (SELECT COUNT(*) FROM questions sq WHERE sq.n_quest_lie = q.id AND sq.id != q.id) as subquestions_count
                    FROM questions q
                    JOIN question_packs p ON q.pack_id = p.id
                    LEFT JOIN questions parent ON q.n_quest_lie = parent.id AND q.n_quest_lie != 0
                    WHERE q.n_quest_lie = ? AND q.id != ?
                    ORDER BY q.id ASC
                """, (qid, qid))
                sub_qs = [dict(row) for row in c.fetchall()]
                conn.close()
                return self._send_json({"parent_id": qid, "subquestions": sub_qs, "total": len(sub_qs)})

            # --- Questions ---
            elif path == "/api/questions":
                query_params = urllib.parse.parse_qs(parsed.query)
                requested_status = query_params.get("status", [None])[0]
                filter_parent = query_params.get("parent_id", [None])[0]

                base_select = """
                    SELECT q.*, p.nom as pack_nom,
                           parent.texte as parent_texte,
                           (SELECT COUNT(*) FROM questions sq WHERE sq.n_quest_lie = q.id AND sq.id != q.id) as subquestions_count
                    FROM questions q
                    LEFT JOIN question_packs p ON q.pack_id = p.id
                    LEFT JOIN questions parent ON q.n_quest_lie = parent.id AND q.n_quest_lie != 0
                """
                if filter_parent is not None:
                    sql = base_select + " WHERE q.id > 0 AND q.n_quest_lie = ? ORDER BY q.id ASC"
                    c.execute(sql, (int(filter_parent),))
                elif requested_status == "all":
                    sql = base_select + " WHERE q.id > 0 ORDER BY q.thematique, q.sujet, q.id"
                    c.execute(sql)
                elif requested_status == "pending_review":
                    sql = base_select + " WHERE q.id > 0 AND q.status = 'pending_review' ORDER BY q.classe, q.id"
                    c.execute(sql)
                else:
                    sql = base_select + " WHERE q.id > 0 AND (q.status = 'validated' OR q.status IS NULL) ORDER BY q.thematique, q.sujet, q.id"
                    c.execute(sql)
                questions = [enrich_question_scale_meta(dict(row)) for row in c.fetchall()]
                conn.close()
                return self._send_json({"questions": questions})

            # --- Questions en attente de validation (Jeu 3, propositions) ---
            elif path == "/api/admin/questions/pending":
                query_params = urllib.parse.parse_qs(parsed.query)
                cl_param = query_params.get("classe", [None])[0]
                if cl_param:
                    c.execute("""
                        SELECT q.*, p.nom as pack_nom 
                        FROM questions q
                        LEFT JOIN question_packs p ON q.pack_id = p.id
                        WHERE q.status IN ('pending', 'pending_review') AND q.classe = ?
                        ORDER BY q.id ASC
                    """, (int(cl_param),))
                else:
                    c.execute("""
                        SELECT q.*, p.nom as pack_nom 
                        FROM questions q
                        LEFT JOIN question_packs p ON q.pack_id = p.id
                        WHERE q.status IN ('pending', 'pending_review')
                        ORDER BY q.classe ASC, q.id ASC
                    """)
                pending_qs = [enrich_question_scale_meta(dict(row)) for row in c.fetchall()]
                
                # Décompte par catégorie dynamique
                c.execute("SELECT classe, COUNT(*) as cnt FROM questions WHERE status IN ('pending', 'pending_review') GROUP BY classe")
                counts_by_class = {str(row["classe"]): row["cnt"] for row in c.fetchall()}
                c.execute("SELECT COUNT(*) as cnt FROM questions WHERE status IN ('pending', 'pending_review') AND classe = 5")
                c5_cnt = c.fetchone()["cnt"]
                c.execute("SELECT COUNT(*) as cnt FROM questions WHERE status IN ('pending', 'pending_review') AND classe = 9")
                c9_cnt = c.fetchone()["cnt"]
                conn.close()
                return self._send_json({
                    "questions": pending_qs,
                    "pending_questions": pending_qs,
                    "total": len(pending_qs),
                    "counts_by_class": counts_by_class,
                    "count_classe_5": c5_cnt,
                    "count_classe_9": c9_cnt
                })

            # --- Statistiques Globales ---
            elif path == "/api/stats":
                c.execute("SELECT COUNT(*) as nb_profiles FROM profiles")
                nb_p = c.fetchone()["nb_profiles"]
                c.execute("SELECT COUNT(*) as nb_questions FROM questions WHERE id > 0")
                nb_q = c.fetchone()["nb_questions"]
                c.execute("SELECT COUNT(*) as nb_answers FROM answers")
                nb_a = c.fetchone()["nb_answers"]
                conn.close()
                return self._send_json({
                    "profiles_count": nb_p,
                    "questions_count": nb_q,
                    "answers_count": nb_a,
                    "app_env": APP_ENV
                })

            conn.close()
            return self._send_json({"error": "Endpoint non trouvé"}, 404)
            
        # Sinon servir les fichiers statiques de l'interface
        return super().do_GET()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')
        data = json.loads(body) if body else {}
        
        conn = get_db()
        c = conn.cursor()
        
        # --- AUTHENTIFICATION & SÉCURITÉ DES SESSIONS ---
        if path == "/api/auth/login":
            login = str(data.get("login", "")).strip()
            password = str(data.get("password", "")).strip()
            if not login or not password:
                conn.close()
                return self._send_json({"error": "Identifiant et mot de passe requis."}, 400)
            
            client_ip = (self.headers.get("X-Forwarded-For") or self.client_address[0] or "unknown").split(",")[0].strip()
            rl_key = (client_ip, login.lower())
            blocked, retry_sec = _check_login_rate_limit(rl_key)
            if blocked:
                conn.close()
                mins = max(1, (retry_sec + 59) // 60)
                return self._send_json({"error": f"Trop de tentatives échouées. Veuillez réessayer dans {mins} minute{'s' if mins > 1 else ''}."}, 429)
            
            c.execute("""
                SELECT p.id, p.pseudo, p.code_profil, p.role, p.avatar, p.email, p.password_hash, p.salt
                FROM profiles p
                LEFT JOIN identity_cards ic ON ic.profile_id = p.id
                WHERE LOWER(p.pseudo) = LOWER(?) 
                   OR LOWER(p.code_profil) = LOWER(?) 
                   OR (p.email IS NOT NULL AND LOWER(p.email) = LOWER(?))
                   OR (p.role = 'admin' AND LOWER(?) IN ('admin', 'administrateur'))
                   OR (ic.prenom IS NOT NULL AND LOWER(ic.prenom) = LOWER(?))
                   OR (ic.nom IS NOT NULL AND LOWER(ic.nom) = LOWER(?))
            """, (login, login, login, login, login, login))
            prof = c.fetchone()
            if not prof:
                _record_failed_login(rl_key)
                conn.close()
                return self._send_json({"error": "Identifiant ou mot de passe incorrect."}, 401)
            
            is_valid = verify_password(password, prof["salt"], prof["password_hash"])
            if not is_valid and prof["role"] == "admin" and not self._is_production_request():
                # Tolérance locale uniquement (désactivée en production pour la sécurité)
                normalized_pw = password.strip().lower()
                if normalized_pw in ["admin2026!", "admin2026", "admin", "ar30960", "affinity2026!", "affinity"]:
                    is_valid = True
            
            if not is_valid:
                _record_failed_login(rl_key)
                conn.close()
                return self._send_json({"error": "Identifiant ou mot de passe incorrect."}, 401)
            
            _clear_failed_logins(rl_key)
            
            prof_id_ok = prof["id"]
            conn.close()
            token = create_session(prof_id_ok)
            record_user_login(prof_id_ok, method="password", handler=self)
            conn_fresh = get_db()
            prof_dict = get_full_profile_data(conn_fresh.cursor(), prof_id_ok)
            conn_fresh.close()
            return self._send_json({"success": True, "token": token, "profile": prof_dict})

        elif path == "/api/auth/register":
            if self._is_production_request():
                conn.close()
                return self._send_json({
                    "error": "Affinity est en cours de développement, sa mise en ligne est prévue pour le 4/01/2027. La création de compte est temporairement désactivée."
                }, 403)
            pseudo = str(data.get("pseudo", "")).strip()
            password = str(data.get("password", "")).strip()
            email = str(data.get("email", "")).strip() or None
            consent_accepted = bool(data.get("consent_accepted"))
            
            if not pseudo:
                conn.close()
                return self._send_json({"error": "Le pseudo est obligatoire."}, 400)
            pwd_ok, pwd_err = validate_password_policy(password, pseudo=pseudo)
            if not pwd_ok:
                conn.close()
                return self._send_json({"error": pwd_err}, 400)
            if not consent_accepted:
                conn.close()
                return self._send_json({"error": "Vous devez certifier avoir 18 ans ou plus, accepter les CGU et consentir au traitement de vos données."}, 400)

            c.execute("SELECT id FROM profiles WHERE LOWER(TRIM(pseudo)) = LOWER(?)", (pseudo,))
            if c.fetchone():
                conn.close()
                return self._send_json({"error": "Ce pseudo est déjà utilisé. Le pseudo doit être unique."}, 409)
            
            salt, p_hash = hash_password(password)
            consent_ts = datetime.now(timezone.utc).isoformat()
            try:
                c.execute(
                    "INSERT INTO profiles (pseudo, avatar, role, password_hash, salt, email, consent_accepted_at, consent_version) VALUES (?, 'user', 'guest', ?, ?, ?, ?, '1.0')",
                    (pseudo, p_hash, salt, email, consent_ts)
                )
                pid = c.lastrowid
                code_prof = f"AFF-{pid}"
                c.execute("UPDATE profiles SET code_profil = ? WHERE id = ?", (code_prof, pid))
                c.execute("INSERT INTO identity_cards (profile_id) VALUES (?)", (pid,))
                c.execute("INSERT OR REPLACE INTO profile_question_access (profile_id, allowed_packs, allowed_classes, allowed_types) VALUES (?, 'ALL', '[1]', 'ALL')", (pid,))
                conn.commit()
                conn.close()
                token = create_session(pid)
                record_user_login(pid, method="register", handler=self)
                conn_fresh = get_db()
                prof_dict = get_full_profile_data(conn_fresh.cursor(), pid)
                conn_fresh.close()
                return self._send_json({"success": True, "token": token, "profile": prof_dict}, 201)
            except sqlite3.IntegrityError:
                conn.close()
                return self._send_json({"error": "Ce pseudo existe déjà. Veuillez en choisir un autre."}, 409)

        elif path == "/api/auth/forgot-password":
            login_or_email = str(data.get("login_or_email", "")).strip()
            if not login_or_email:
                conn.close()
                return self._send_json({"error": "Veuillez saisir votre pseudo, code profil ou adresse e-mail."}, 400)
            
            c.execute("""
                SELECT id, pseudo, code_profil, email
                FROM profiles
                WHERE LOWER(pseudo) = LOWER(?) OR LOWER(code_profil) = LOWER(?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?))
            """, (login_or_email, login_or_email, login_or_email))
            prof = c.fetchone()
            if not prof:
                conn.close()
                return self._send_json({"error": "Réinitialisation impossible : aucun compte trouvé avec cet identifiant ou pseudo."}, 404)
            
            user_email = (prof["email"] or "").strip()
            if not user_email:
                conn.close()
                return self._send_json({"error": "Réinitialisation impossible : aucune adresse e-mail n'est renseignée sur ce compte."}, 400)
            masked = mask_email(user_email)
            is_prod = self._is_production_request()
            
            # Génération du code temporaire à 6 chiffres (valable 15 minutes)
            reset_code = f"{secrets.randbelow(900000) + 100000}"
            expires_at = (datetime.now(timezone.utc) + timedelta(minutes=15)).isoformat()
            
            if is_prod:
                sent_ok, sent_err = send_reset_email_smtp(user_email, prof["pseudo"], reset_code)
                if not sent_ok:
                    conn.close()
                    if sent_err == "SMTP_NOT_CONFIGURED":
                        return self._send_json({"error": "Réinitialisation impossible : l'envoi d'e-mails (SMTP) n'est pas encore configuré en production."}, 503)
                    return self._send_json({"error": "Réinitialisation impossible : échec lors de l'envoi de l'e-mail. Veuillez réessayer plus tard."}, 502)
                c.execute("INSERT INTO password_resets (profile_id, reset_code, expires_at) VALUES (?, ?, ?)",
                          (prof["id"], reset_code, expires_at))
                conn.commit()
                conn.close()
                return self._send_json({
                    "success": True,
                    "profile_id": prof["id"],
                    "pseudo": prof["pseudo"],
                    "email_masked": masked,
                    "email_sent": True,
                    "message": f"Un code de réinitialisation a été envoyé à {masked}."
                })

            # Environnement local : tentative d'envoi SMTP si configuré, sinon affichage du code à l'écran
            sent_ok, _ = send_reset_email_smtp(user_email, prof["pseudo"], reset_code)
            c.execute("INSERT INTO password_resets (profile_id, reset_code, expires_at) VALUES (?, ?, ?)",
                      (prof["id"], reset_code, expires_at))
            conn.commit()
            conn.close()
            
            if sent_ok:
                return self._send_json({
                    "success": True,
                    "profile_id": prof["id"],
                    "pseudo": prof["pseudo"],
                    "email_masked": masked,
                    "email_sent": True,
                    "message": f"Un code de réinitialisation a été envoyé à {masked}."
                })

            return self._send_json({
                "success": True,
                "profile_id": prof["id"],
                "pseudo": prof["pseudo"],
                "email_masked": masked,
                "email_sent": False,
                "reset_code": reset_code,
                "message": f"Code de réinitialisation généré (mode local) : {reset_code}"
            })

        elif path == "/api/auth/reset-password":
            login_or_email = str(data.get("login_or_email", "")).strip()
            reset_code = str(data.get("reset_code", "")).strip()
            new_password = str(data.get("new_password", "")).strip()
            
            if not login_or_email or not reset_code or not new_password:
                conn.close()
                return self._send_json({"error": "Identifiant, code de réinitialisation et nouveau mot de passe requis."}, 400)
            pwd_ok, pwd_err = validate_password_policy(new_password, pseudo=login_or_email)
            if not pwd_ok:
                conn.close()
                return self._send_json({"error": pwd_err}, 400)
                
            c.execute("""
                SELECT id, pseudo, code_profil, email
                FROM profiles
                WHERE LOWER(pseudo) = LOWER(?) OR LOWER(code_profil) = LOWER(?) OR (email IS NOT NULL AND LOWER(email) = LOWER(?))
            """, (login_or_email, login_or_email, login_or_email))
            prof = c.fetchone()
            if not prof:
                conn.close()
                return self._send_json({"error": "Profil introuvable."}, 404)
                
            now_str = datetime.now(timezone.utc).isoformat()
            c.execute("""
                SELECT id, expires_at, used
                FROM password_resets
                WHERE profile_id = ? AND reset_code = ? AND used = 0 AND expires_at > ?
                ORDER BY id DESC LIMIT 1
            """, (prof["id"], reset_code, now_str))
            reset_entry = c.fetchone()
            if not reset_entry:
                conn.close()
                return self._send_json({"error": "Code de réinitialisation invalide ou expiré. Veuillez refaire une demande."}, 400)
                
            salt, p_hash = hash_password(new_password)
            c.execute("UPDATE profiles SET password_hash = ?, salt = ? WHERE id = ?", (p_hash, salt, prof["id"]))
            c.execute("UPDATE password_resets SET used = 1 WHERE id = ?", (reset_entry["id"],))
            c.execute("DELETE FROM sessions WHERE profile_id = ?", (prof["id"],))
            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "message": "Votre mot de passe a été réinitialisé avec succès ! Vous pouvez maintenant vous connecter."
            })

        elif path == "/api/auth/logout":
            token = self.get_auth_token()
            if token:
                delete_session(token)
            conn.close()
            return self._send_json({"success": True})

        elif path == "/api/auth/change-password":
            user = self.get_current_user()
            if not user:
                conn.close()
                return self._send_json({"error": "Authentification requise."}, 401)
            old_pwd = str(data.get("old_password", ""))
            new_pwd = str(data.get("new_password", "")).strip()
            if len(new_pwd) < 4:
                conn.close()
                return self._send_json({"error": "Le nouveau mot de passe doit comporter au moins 4 caractères."}, 400)
            c.execute("SELECT password_hash, salt FROM profiles WHERE id = ?", (user["id"],))
            prow = c.fetchone()
            if not prow or not verify_password(old_pwd, prow["salt"], prow["password_hash"]):
                conn.close()
                return self._send_json({"error": "Ancien mot de passe incorrect."}, 403)
            s, h = hash_password(new_pwd)
            c.execute("UPDATE profiles SET salt = ?, password_hash = ? WHERE id = ?", (s, h, user["id"]))
            log_user_action(c, user["id"], user.get("pseudo"), action_category="modification", action_type="PASSWORD_CHANGE", summary="Mot de passe modifié par l'utilisateur", target_label="Sécurité")
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": "Mot de passe mis à jour avec succès."})

        elif path == "/api/admin/reset-password":
            user = self.get_current_user()
            if not user or user.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Action réservée à l'administrateur."}, 403)
            target_id = data.get("profile_id")
            new_pwd = str(data.get("new_password", "")).strip()
            if not target_id or not new_pwd:
                conn.close()
                return self._send_json({"error": "Profil cible et mot de passe requis."}, 400)
            t_row = c.execute("SELECT pseudo FROM profiles WHERE id = ?", (target_id,)).fetchone()
            t_pseudo = t_row["pseudo"] if t_row else None
            pwd_ok, pwd_err = validate_password_policy(new_pwd, pseudo=t_pseudo)
            if not pwd_ok:
                conn.close()
                return self._send_json({"error": pwd_err}, 400)
            s, h = hash_password(new_pwd)
            c.execute("UPDATE profiles SET salt = ?, password_hash = ? WHERE id = ?", (s, h, target_id))
            log_user_action(c, target_id, None, action_category="modification", action_type="PASSWORD_CHANGE", summary="Mot de passe réinitialisé par l'administrateur", target_label="Sécurité")
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": f"Mot de passe réinitialisé pour le profil #{target_id}."})

        # Création de profil
        elif path == "/api/profiles":
            pseudo = data.get("pseudo", "").strip()
            if not pseudo:
                conn.close()
                return self._send_json({"error": "Le pseudo est requis."}, 400)
            avatar = data.get("avatar", "user")
            try:
                c.execute("INSERT INTO profiles (pseudo, avatar, role) VALUES (?, ?, 'guest')", (pseudo, avatar))
                pid = c.lastrowid
                code_prof = f"AFF-{pid}"
                c.execute("UPDATE profiles SET code_profil = ? WHERE id = ?", (code_prof, pid))
                c.execute("INSERT INTO identity_cards (profile_id) VALUES (?)", (pid,))
                # Accès par défaut pour les nouveaux profils invités : classe 1 (Standards) uniquement
                c.execute("INSERT OR REPLACE INTO profile_question_access (profile_id, allowed_packs, allowed_classes, allowed_types) VALUES (?, 'ALL', '[1]', 'ALL')", (pid,))
                conn.commit()
                conn.close()
                return self._send_json({"success": True, "id": pid, "pseudo": pseudo, "code_profil": code_prof, "role": "guest"}, 201)
            except sqlite3.IntegrityError:
                conn.close()
                return self._send_json({"error": "Ce pseudo existe déjà."}, 409)

        # Mise à jour de la photo / avatar de profil (image encodée data:image/*;base64 ou vide pour réinitialiser)
        elif path.startswith("/api/profiles/") and path.endswith("/avatar"):
            try:
                pid = int(path.split("/")[3])
            except Exception:
                conn.close()
                return self._send_json({"error": "Identifiant de profil invalide."}, 400)

            auth_user = self.get_current_user()
            if not auth_user:
                conn.close()
                return self._send_json({"error": "Connexion requise pour modifier un avatar."}, 401)
            if auth_user.get("role") != "admin" and int(auth_user.get("id") or 0) != pid:
                conn.close()
                return self._send_json({"error": "Vous ne pouvez modifier que votre propre avatar."}, 403)

            c.execute("SELECT id, pseudo FROM profiles WHERE id = ?", (pid,))
            target_prof = c.fetchone()
            if not target_prof:
                conn.close()
                return self._send_json({"error": "Profil introuvable."}, 404)

            raw_avatar = data.get("avatar")
            avatar_str = "" if raw_avatar is None else str(raw_avatar).strip()
            if avatar_str == "" or avatar_str == "user":
                saved_avatar = "user"
            else:
                if len(avatar_str) > 350000:
                    conn.close()
                    return self._send_json({"error": "L'image est trop volumineuse (maximum 250 Ko après compression)."}, 400)
                if not re.match(r"^data:image/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\r\n]+$", avatar_str):
                    conn.close()
                    return self._send_json({"error": "Format d'image invalide (PNG, JPG, WebP ou GIF attendu)."}, 400)
                saved_avatar = avatar_str

            c.execute("UPDATE profiles SET avatar = ? WHERE id = ?", (saved_avatar, pid))
            log_user_action(
                c,
                pid,
                target_prof["pseudo"],
                action_category="modification",
                action_type="AVATAR_UPDATE",
                summary="Avatar de profil mis à jour" if saved_avatar != "user" else "Avatar de profil réinitialisé",
                target_id=str(pid),
                target_label=target_prof["pseudo"],
            )
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "id": pid, "avatar": saved_avatar})

        # Mise à jour de la fiche d'identité
        elif path.startswith("/api/profiles/") and path.endswith("/identity"):
            pid = int(path.split("/")[3])
            
            # Mise à jour du pseudo si renseigné (unicité stricte insensible à la casse)
            new_pseudo = data.get("pseudo")
            if new_pseudo and str(new_pseudo).strip():
                clean_pseudo = str(new_pseudo).strip()
                c.execute("SELECT id FROM profiles WHERE LOWER(TRIM(pseudo)) = LOWER(?) AND id != ?", (clean_pseudo, pid))
                if c.fetchone():
                    conn.close()
                    return self._send_json({"error": "Ce pseudo est déjà utilisé par un autre membre. Le pseudo doit être unique."}, 409)
                try:
                    c.execute("UPDATE profiles SET pseudo = ? WHERE id = ?", (clean_pseudo, pid))
                except sqlite3.IntegrityError:
                    conn.close()
                    return self._send_json({"error": "Ce pseudo est déjà utilisé par un autre membre. Le pseudo doit être unique."}, 409)

            # Mise à jour de l'adresse e-mail si transmise
            if "email" in data:
                new_email = str(data.get("email", "")).strip() or None
                c.execute("UPDATE profiles SET email = ? WHERE id = ?", (new_email, pid))

            # 1. Validation de la date de naissance et cohérence de l'âge
            date_naiss = str(data.get("date_naissance", "")).strip() if data.get("date_naissance") else ""
            if date_naiss:
                c_age, age_err = validate_birth_date_and_age(date_naiss)
                if age_err:
                    conn.close()
                    return self._send_json({"error": age_err}, 400)

            # 2. Validation d'existence des pays (limité à France, UE, Hors UE)
            pays_naiss = str(data.get("pays_naissance", "")).strip() if data.get("pays_naissance") else ""
            if pays_naiss:
                is_ok, canonical = is_valid_country(pays_naiss)
                if not is_ok:
                    conn.close()
                    return self._send_json({"error": f"Le pays de naissance '{pays_naiss}' doit être sélectionné parmi : France, UE, Hors UE."}, 400)
                pays_naiss = canonical

            hab_pays = str(data.get("habite_pays", "")).strip() if data.get("habite_pays") else ""
            if hab_pays:
                is_ok, canonical = is_valid_country(hab_pays)
                if not is_ok:
                    conn.close()
                    return self._send_json({"error": f"Le pays de résidence '{hab_pays}' doit être sélectionné parmi : France, UE, Hors UE."}, 400)
                hab_pays = canonical

            hab_commune = str(data.get("habite_commune", "")).strip() if data.get("habite_commune") else ""
            hab_reg_dept = str(data.get("habite_region_dept", "")).strip() if data.get("habite_region_dept") else ""
            
            # Cohérence par défaut si commune saisie sans pays
            if hab_commune and not hab_pays:
                hab_pays = "France"

            # 3. Si Pays == France, limiter et vérifier le département et la cohérence avec la commune
            if hab_pays == "France":
                is_ok, err_msg, canonical_dept = validate_france_dept_and_commune(hab_reg_dept, hab_commune)
                if not is_ok:
                    conn.close()
                    return self._send_json({"error": err_msg}, 400)
                if canonical_dept:
                    hab_reg_dept = canonical_dept

            trav_commune = str(data.get("travail_commune", "")).strip() if data.get("travail_commune") else ""
            trav_reg_dept = str(data.get("travail_region_dept", "")).strip() if data.get("travail_region_dept") else ""
            trav_pays = str(data.get("travail_pays", "")).strip() if data.get("travail_pays") else ""

            ville_val = hab_commune or str(data.get("ville", "")).strip()

            # Calcul synthétique de mensurations si les tours individuels sont saisis
            tp = float(data["tour_poitrine"]) if data.get("tour_poitrine") not in (None, "") else None
            tt = float(data["tour_taille"]) if data.get("tour_taille") not in (None, "") else None
            th = float(data["tour_hanches"]) if data.get("tour_hanches") not in (None, "") else None

            mens_val = data.get("mensurations", "")
            if (not mens_val or mens_val == "") and (tp or tt or th):
                mens_val = f"{int(tp) if tp else '-'}-{int(tt) if tt else '-'}-{int(th) if th else '-'}"

            # Validation du champ 'À la recherche de'
            recherche_val = str(data.get("recherche_de", "")).strip() if data.get("recherche_de") else ""
            if recherche_val:
                norm_val = recherche_val.replace("'", "’")
                match_choice = next((c for c in CHOIX_RECHERCHE if c.replace("'", "’") == norm_val), None)
                if not match_choice:
                    conn.close()
                    return self._send_json({"error": "Choix invalide pour 'À la recherche de'. Choix attendus : Échanges et Amitié, Recherche d’un(e) partenaire, Plus si affinité, Je ne sais pas vraiment."}, 400)
                recherche_val = match_choice

            sit_famille_val = str(data.get("situation_famille", "")).strip() if data.get("situation_famille") else (str(data.get("statut", "")).strip() if data.get("statut") else "")
            CHOIX_ORIENTATION = ("Hétérosexuel(le)", "Homosexuel(le)", "Bisexuel(le)")
            orientation_val = str(data.get("orientation_sexuelle", "")).strip() if data.get("orientation_sexuelle") is not None else ""

            c.execute("SELECT * FROM identity_cards WHERE profile_id = ?", (pid,))
            old_card_row = c.fetchone()
            if data.get("orientation_sexuelle") is None and old_card_row and "orientation_sexuelle" in old_card_row.keys():
                orientation_val = old_card_row["orientation_sexuelle"] or ""
            if not orientation_val:
                conn.close()
                return self._send_json({"error": "Le champ 'Orientation sexuelle' est obligatoire (Hétérosexuel(le), Homosexuel(le) ou Bisexuel(le))."}, 400)
            if orientation_val not in CHOIX_ORIENTATION:
                conn.close()
                return self._send_json({"error": "Choix invalide pour 'Orientation sexuelle'. Choix attendus : Hétérosexuel(le), Homosexuel(le), Bisexuel(le)."}, 400)

            c.execute("""
                INSERT INTO identity_cards (
                    profile_id, nom, prenom, date_naissance, sexe, ville, statut, bio,
                    situation_famille, recherche_de, orientation_sexuelle,
                    pays_naissance, habite_pays, habite_region_dept, habite_commune,
                    travail_pays, travail_region_dept, travail_commune,
                    taille, poids, pointure, tour_poitrine, tour_taille, tour_hanches, mensurations,
                    origines, couleur_cheveux, style, aime_chez_moi, aime_pas_chez_moi, updated_at
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(profile_id) DO UPDATE SET
                    nom = CASE WHEN excluded.nom != '' THEN excluded.nom ELSE identity_cards.nom END,
                    prenom = CASE WHEN excluded.prenom != '' THEN excluded.prenom ELSE identity_cards.prenom END,
                    date_naissance = excluded.date_naissance,
                    sexe = excluded.sexe,
                    ville = excluded.ville,
                    statut = excluded.statut,
                    bio = excluded.bio,
                    situation_famille = excluded.situation_famille,
                    recherche_de = excluded.recherche_de,
                    orientation_sexuelle = excluded.orientation_sexuelle,
                    pays_naissance = excluded.pays_naissance,
                    habite_pays = excluded.habite_pays,
                    habite_region_dept = excluded.habite_region_dept,
                    habite_commune = excluded.habite_commune,
                    travail_pays = excluded.travail_pays,
                    travail_region_dept = excluded.travail_region_dept,
                    travail_commune = excluded.travail_commune,
                    taille = COALESCE(excluded.taille, identity_cards.taille),
                    poids = COALESCE(excluded.poids, identity_cards.poids),
                    pointure = COALESCE(excluded.pointure, identity_cards.pointure),
                    tour_poitrine = COALESCE(excluded.tour_poitrine, identity_cards.tour_poitrine),
                    tour_taille = COALESCE(excluded.tour_taille, identity_cards.tour_taille),
                    tour_hanches = COALESCE(excluded.tour_hanches, identity_cards.tour_hanches),
                    mensurations = CASE WHEN excluded.mensurations != '' THEN excluded.mensurations ELSE identity_cards.mensurations END,
                    origines = CASE WHEN excluded.origines != '' THEN excluded.origines ELSE identity_cards.origines END,
                    couleur_cheveux = CASE WHEN excluded.couleur_cheveux != '' THEN excluded.couleur_cheveux ELSE identity_cards.couleur_cheveux END,
                    style = CASE WHEN excluded.style != '' THEN excluded.style ELSE identity_cards.style END,
                    aime_chez_moi = excluded.aime_chez_moi,
                    aime_pas_chez_moi = excluded.aime_pas_chez_moi,
                    updated_at = CURRENT_TIMESTAMP
            """, (
                pid,
                data.get("nom", ""),
                data.get("prenom", ""),
                date_naiss,
                int(data.get("sexe", 0)),
                ville_val,
                sit_famille_val,
                data.get("bio", ""),
                sit_famille_val,
                recherche_val,
                orientation_val,
                pays_naiss,
                hab_pays,
                hab_reg_dept,
                hab_commune,
                trav_pays,
                trav_reg_dept,
                trav_commune,
                int(data["taille"]) if data.get("taille") not in (None, "") else None,
                int(data["poids"]) if data.get("poids") not in (None, "") else None,
                float(data["pointure"]) if data.get("pointure") not in (None, "") else None,
                tp,
                tt,
                th,
                mens_val,
                data.get("origines", ""),
                data.get("couleur_cheveux", ""),
                data.get("style", ""),
                data.get("aime_chez_moi", ""),
                data.get("aime_pas_chez_moi", "")
            ))

            # Audit log de la modification de la fiche d'identité
            c.execute("SELECT pseudo FROM profiles WHERE id = ?", (pid,))
            p_row = c.fetchone()
            act_pseudo = p_row["pseudo"] if p_row else f"Profil #{pid}"

            # Déterminer si 1ère saisie ou modification
            is_card_modification = bool(old_card_row and any(old_card_row[k] for k in ["habite_commune", "taille", "poids", "sexe", "situation_famille", "recherche_de"] if k in old_card_row.keys()))
            card_nature = "Modification" if is_card_modification else "1ère saisie"
            card_category = "modification" if is_card_modification else "reponse"

            changes = {}
            summ_parts = []

            def check_field_diff(label, old_val, new_val, unit=""):
                u_str = f" {unit}" if unit and new_val else ""
                if is_card_modification:
                    if old_val and new_val and str(old_val).strip() != str(new_val).strip():
                        changes[label] = {"old": old_val, "new": new_val}
                        summ_parts.append(f"{label} : {old_val}{u_str} ➔ {new_val}{u_str}")
                    elif not old_val and new_val:
                        changes[label] = {"old": None, "new": new_val}
                        summ_parts.append(f"{label} : {new_val}{u_str}")
                else:
                    if new_val:
                        summ_parts.append(f"{label} : {new_val}{u_str}")

            check_field_diff("Commune", old_card_row["habite_commune"] if old_card_row else None, ville_val)
            old_sexe_str = ("Homme" if old_card_row["sexe"] == 1 else "Femme") if old_card_row and old_card_row["sexe"] in (1, 2) else None
            new_sexe_str = ("Homme" if int(data.get("sexe")) == 1 else "Femme") if data.get("sexe") in (1, 2, "1", "2") else None
            check_field_diff("Sexe", old_sexe_str, new_sexe_str)
            check_field_diff("Taille", old_card_row["taille"] if old_card_row else None, data.get("taille"), "cm")
            check_field_diff("Poids", old_card_row["poids"] if old_card_row else None, data.get("poids"), "kg")
            check_field_diff("Statut", old_card_row["situation_famille"] if old_card_row else None, sit_famille_val)
            check_field_diff("Recherche", old_card_row["recherche_de"] if old_card_row else None, recherche_val)
            check_field_diff("Orientation sexuelle", old_card_row["orientation_sexuelle"] if (old_card_row and "orientation_sexuelle" in old_card_row.keys()) else None, orientation_val)

            summ_str = "Mise à jour Fiche : " + (", ".join(summ_parts) if summ_parts else "Informations enregistrées")
            det_data = dict(data)
            det_data["nature"] = card_nature
            det_data["changes"] = changes if is_card_modification else None
            log_user_action(c, pid, act_pseudo, action_category=card_category, action_type="IDENTITY_CARD_UPDATE", summary=summ_str, target_id=pid, target_label="Fiche d'identité", details=det_data, nature=card_nature)

            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": "Fiche d'identité mise à jour avec succès."})

        # Enregistrement des réponses d'identité "+ sur vous" (soi)
        elif path.startswith("/api/profiles/") and path.endswith("/identity-answers/self"):
            pid = int(path.split("/")[3])
            c.execute("SELECT role FROM profiles WHERE id = ?", (pid,))
            prof_row = c.fetchone()
            if prof_row and prof_row["role"] == "admin":
                conn.close()
                return self._send_json({"error": "Un administrateur ne répond pas aux questionnaires."}, 403)

            if "answers" in data and isinstance(data["answers"], list):
                answers_list = data["answers"]
            elif "question_id" in data:
                answers_list = [data]
            else:
                answers_list = []

            input_mode = str(data.get("source") or "manuel").strip().lower()
            for ans in answers_list:
                qid = ans.get("question_id")
                v_num = ans.get("valeur_num")
                v_txt = ans.get("valeur_text")
                if qid:
                    c.execute("SELECT valeur_num, valeur_text FROM identity_answers_self WHERE profile_id = ? AND question_id = ?", (pid, qid))
                    prev_self = c.fetchone()
                    is_mod_self = prev_self is not None and (prev_self["valeur_num"] is not None or (prev_self["valeur_text"] or "").strip() != "")
                    nat_self = "Modification" if is_mod_self else "1ère saisie"
                    cat_self = "modification" if is_mod_self else "reponse"

                    c.execute("""
                        INSERT INTO identity_answers_self (profile_id, question_id, valeur_num, valeur_text, updated_at)
                        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(profile_id, question_id) DO UPDATE SET
                            valeur_num = excluded.valeur_num,
                            valeur_text = excluded.valeur_text,
                            updated_at = CURRENT_TIMESTAMP
                    """, (pid, qid, float(v_num) if v_num not in (None, "") else None, str(v_txt).strip() if v_txt else None))
                    
                    c.execute("SELECT sujet, texte FROM questions WHERE id = ?", (qid,))
                    q_inf = c.fetchone()
                    q_suj = q_inf["sujet"] if q_inf else f"Question #{qid}"
                    q_txt = q_inf["texte"] if q_inf else ""
                    val_disp = str(int(float(v_num))) if (v_num is not None and float(v_num) == int(float(v_num))) else (str(v_num) if v_num is not None else (v_txt or ""))
                    summ = f"+ sur vous ({q_suj}) : {val_disp}" + (" [via Voix]" if input_mode == "voix" else "")
                    log_user_action(c, pid, None, action_category=cat_self, action_type="IDENTITY_SELF", summary=summ, target_id=qid, target_label=q_txt, details={"question_id": qid, "sujet": q_suj, "valeur_num": v_num, "valeur_text": v_txt, "input_mode": input_mode}, nature=nat_self)
            conn.commit()

            # Sexe du profil pour déterminer exactement les questions éligibles (identique au GET)
            c.execute("SELECT sexe FROM identity_cards WHERE profile_id = ?", (pid,))
            ic_row = c.fetchone()
            prof_sexe = ic_row["sexe"] if ic_row and ic_row["sexe"] is not None else 0

            if prof_sexe == 1:
                c.execute("SELECT id FROM questions WHERE classe = 8 AND type = 'P' AND cible IN (0, 1)")
            elif prof_sexe == 2:
                c.execute("SELECT id FROM questions WHERE classe = 8 AND type = 'P' AND cible IN (0, 2)")
            else:
                c.execute("SELECT id FROM questions WHERE classe = 8 AND type = 'P'")
            eligible_qids = [row["id"] for row in c.fetchall()]
            tot_q = len(eligible_qids)

            if tot_q > 0:
                placeholders = ",".join("?" for _ in eligible_qids)
                c.execute(f"""
                    SELECT COUNT(DISTINCT question_id) as cnt 
                    FROM identity_answers_self
                    WHERE profile_id = ? 
                      AND question_id IN ({placeholders})
                      AND (valeur_num IS NOT NULL OR (valeur_text IS NOT NULL AND TRIM(valeur_text) != ''))
                """, [pid] + eligible_qids)
                ans_count = c.fetchone()["cnt"]
            else:
                ans_count = 0

            pct = round((ans_count / tot_q) * 100) if tot_q > 0 else 100

            conn.close()
            return self._send_json({
                "success": True,
                "ok": True,
                "saved": len(answers_list),
                "answered": ans_count,
                "total": tot_q,
                "completion": pct,
                "self_completion_pct": pct
            })

        # Enregistrement des critères d'identité "+ sur l'autre" (tolérances partenaire)
        elif path.startswith("/api/profiles/") and path.endswith("/identity-answers/partner"):
            pid = int(path.split("/")[3])
            c.execute("SELECT role FROM profiles WHERE id = ?", (pid,))
            prof_row = c.fetchone()
            if prof_row and prof_row["role"] == "admin":
                conn.close()
                return self._send_json({"error": "Un administrateur ne répond pas aux questionnaires."}, 403)

            if "criteria" in data and isinstance(data["criteria"], list):
                criteria_list = data["criteria"]
            elif "question_id" in data:
                criteria_list = [data]
            else:
                criteria_list = []

            input_mode = str(data.get("source") or "manuel").strip().lower()
            for crit in criteria_list:
                qid = crit.get("question_id")
                min_v = crit.get("min_val")
                max_v = crit.get("max_val")
                opts = crit.get("options", [])
                indiff = 1 if crit.get("indifferent") else 0
                if qid:
                    c.execute("SELECT min_val, max_val, options_json, indifferent FROM identity_answers_partner WHERE profile_id = ? AND question_id = ?", (pid, qid))
                    prev_partner = c.fetchone()
                    is_mod_part = prev_partner is not None
                    nat_part = "Modification" if is_mod_part else "1ère saisie"
                    cat_part = "modification" if is_mod_part else "reponse"

                    opts_json = json.dumps(opts) if isinstance(opts, list) else json.dumps([])
                    c.execute("""
                        INSERT INTO identity_answers_partner (profile_id, question_id, min_val, max_val, options_json, indifferent, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(profile_id, question_id) DO UPDATE SET
                            min_val = excluded.min_val,
                            max_val = excluded.max_val,
                            options_json = excluded.options_json,
                            indifferent = excluded.indifferent,
                            updated_at = CURRENT_TIMESTAMP
                    """, (pid, qid, float(min_v) if min_v not in (None, "") else None, float(max_v) if max_v not in (None, "") else None, opts_json, indiff))
                    
                    c.execute("SELECT sujet, texte FROM questions WHERE id = ?", (qid,))
                    q_inf = c.fetchone()
                    q_suj = q_inf["sujet"] if q_inf else f"Question #{qid}"
                    q_txt = q_inf["texte"] if q_inf else ""
                    if indiff:
                        summ = f"+ sur l'autre ({q_suj}) : Ouvert(e) à tout"
                    elif min_v is not None and max_v is not None:
                        min_disp = int(float(min_v)) if float(min_v) == int(float(min_v)) else min_v
                        max_disp = int(float(max_v)) if float(max_v) == int(float(max_v)) else max_v
                        summ = f"+ sur l'autre ({q_suj}) : [{min_disp} à {max_disp}]"
                    elif opts:
                        summ = f"+ sur l'autre ({q_suj}) : Options {opts}"
                    else:
                        summ = f"+ sur l'autre ({q_suj}) : Critère renseigné"
                    if input_mode == "voix":
                        summ += " [via Voix]"
                    log_user_action(c, pid, None, action_category=cat_part, action_type="IDENTITY_PARTNER", summary=summ, target_id=qid, target_label=q_txt, details={"question_id": qid, "sujet": q_suj, "min_val": min_v, "max_val": max_v, "options": opts, "indifferent": bool(indiff), "input_mode": input_mode}, nature=nat_part)
            conn.commit()

            # Sexe du profil pour déterminer exactement les questions éligibles partenaire (identique au GET)
            c.execute("SELECT sexe FROM identity_cards WHERE profile_id = ?", (pid,))
            ic_row = c.fetchone()
            prof_sexe = ic_row["sexe"] if ic_row and ic_row["sexe"] is not None else 0

            if prof_sexe == 1:
                c.execute("SELECT id FROM questions WHERE classe = 8 AND type = 'T' AND cible IN (0, 2)")
            elif prof_sexe == 2:
                c.execute("SELECT id FROM questions WHERE classe = 8 AND type = 'T' AND cible IN (0, 1)")
            else:
                c.execute("SELECT id FROM questions WHERE classe = 8 AND type = 'T'")
            eligible_qids = [row["id"] for row in c.fetchall()]
            tot_q = len(eligible_qids)

            if tot_q > 0:
                placeholders = ",".join("?" for _ in eligible_qids)
                c.execute(f"""
                    SELECT COUNT(DISTINCT question_id) as cnt 
                    FROM identity_answers_partner
                    WHERE profile_id = ?
                      AND question_id IN ({placeholders})
                      AND (indifferent = 1 OR (min_val IS NOT NULL AND max_val IS NOT NULL) OR (options_json IS NOT NULL AND options_json != '[]' AND options_json != ''))
                """, [pid] + eligible_qids)
                ans_count = c.fetchone()["cnt"]
            else:
                ans_count = 0

            pct = round((ans_count / tot_q) * 100) if tot_q > 0 else 100

            conn.close()
            return self._send_json({
                "success": True,
                "ok": True,
                "saved": len(criteria_list),
                "answered": ans_count,
                "total": tot_q,
                "completion": pct,
                "partner_completion_pct": pct
            })

        # Création d'une demande d'accès ou de suppression à l'administrateur
        elif path == "/api/access-requests":
            pid = data.get("profile_id")
            target_type = data.get("target_type", "classe")
            target_value = data.get("target_value", "")
            action_type = data.get("action_type", "grant") # 'grant' (demande d'accès) ou 'revoke' (demande de suppression)
            if not pid or not target_value:
                conn.close()
                return self._send_json({"error": "Paramètres manquants."}, 400)
            if target_type == "classe":
                val_str = str(target_value).strip()
                if val_str in ("1", "Classe 1", "Classe 1 - Standards", "Catégorie 1", "Catégorie 1 - Au quotidien") and action_type == "revoke":
                    conn.close()
                    return self._send_json({"error": "La Catégorie 1 - Au quotidien est toujours accordée et ne peut pas être retirée."}, 400)
                if val_str in ("8", "Classe 8", "Classe 8 - Identité"):
                    conn.close()
                    return self._send_json({"error": "La Classe 8 - Identité est accessible exclusivement via + sur moi et ne peut pas être retirée."}, 400)
            c.execute("""
                INSERT INTO admin_access_requests (profile_id, target_type, target_value, action_type, status)
                VALUES (?, ?, ?, ?, 'pending')
            """, (pid, target_type, str(target_value), action_type))
            req_id = c.lastrowid
            msg = "Demande d'accès transmise à l'administrateur." if action_type == "grant" else "Demande de suppression d'accès transmise à l'administrateur."
            log_user_action(c, pid, None, action_category="modification", action_type="ACCESS_REQUEST", summary=msg, target_id=req_id, target_label=f"{target_type} {target_value}", details={"target_type": target_type, "target_value": target_value, "action_type": action_type})
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "id": req_id, "action_type": action_type, "message": msg}, 201)

        # Enregistrement de réponses au questionnaire
        elif path == "/api/voice/recognize":
            conn.close()
            audio_b64 = data.get("audio_b64", "")
            choices_list = data.get("choices", [])
            res = self._recognize_voice_wav(audio_b64, choices_list)
            return self._send_json(res, 200 if res.get("ok") or "text" in res else 400)

        elif path == "/api/answers":
            profile_id = data.get("profile_id")
            answers_list = data.get("answers", [])
            if not profile_id or not answers_list:
                conn.close()
                return self._send_json({"error": "Données incomplètes."}, 400)

            c.execute("SELECT pseudo, role FROM profiles WHERE id = ?", (profile_id,))
            prof_row = c.fetchone()
            prof_pseudo = prof_row["pseudo"] if prof_row else f"Profil #{profile_id}"

            # Déterminer les anciennes réponses existantes avant la mise à jour pour détecter 1ère saisie vs modification
            distinct_qids = list({ans.get("question_id") for ans in answers_list if ans.get("question_id") is not None})
            old_answers_by_q = {}
            for qid in distinct_qids:
                c.execute("SELECT axis, value FROM answers WHERE profile_id = ? AND question_id = ?", (profile_id, qid))
                old_answers_by_q[qid] = {r["axis"]: r["value"] for r in c.fetchall()}

            # Regrouper les réponses par question pour un enregistrement propre
            grouped_by_q = {}
            root_is_private = data.get("is_private")
            for ans in answers_list:
                qid = ans.get("question_id")
                ax = ans.get("axis")
                val = ans.get("value")
                item_priv = ans.get("is_private", root_is_private)
                if item_priv is not None:
                    priv_flag = 1 if bool(item_priv) else 0
                    c.execute("""
                        INSERT INTO answers (profile_id, question_id, axis, value, is_private)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT(profile_id, question_id, axis) DO UPDATE SET
                            value = excluded.value,
                            is_private = excluded.is_private,
                            created_at = CURRENT_TIMESTAMP
                    """, (profile_id, qid, ax, val, priv_flag))
                else:
                    c.execute("SELECT MAX(COALESCE(is_private, 0)) as pflag, COUNT(*) as cnt FROM answers WHERE profile_id = ? AND question_id = ?", (profile_id, qid))
                    p_row = c.fetchone()
                    if p_row and int(p_row["cnt"] or 0) > 0:
                        existing_priv = int(p_row["pflag"] or 0)
                    else:
                        c.execute("SELECT classe FROM questions WHERE id = ?", (qid,))
                        qc_row = c.fetchone()
                        existing_priv = 1 if (qc_row and int(qc_row["classe"] or 0) in (4, 5, 9)) else 0
                    c.execute("""
                        INSERT INTO answers (profile_id, question_id, axis, value, is_private)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT(profile_id, question_id, axis) DO UPDATE SET
                            value = excluded.value,
                            created_at = CURRENT_TIMESTAMP
                    """, (profile_id, qid, ax, val, existing_priv))
                if qid not in grouped_by_q:
                    grouped_by_q[qid] = {}
                grouped_by_q[qid][ax] = val

            # Historisation d'audit pour chaque question répondue
            axis_labels = {
                "V": "Vécu",
                "A": "Actuel",
                "D": "Désiré",
                "P": "Attendu autre",
                "G": "Goût"
            }
            axis_order = {"V": 1, "A": 2, "D": 3, "P": 4, "G": 5}
            input_mode = str(data.get("source") or "manuel").strip().lower()
            for qid, ax_vals in grouped_by_q.items():
                old_ax_vals = old_answers_by_q.get(qid, {})
                is_modification = any(k in old_ax_vals for k in ax_vals.keys())
                nature = "Modification" if is_modification else "1ère saisie"
                action_category = "modification" if is_modification else "reponse"

                c.execute("SELECT texte, sujet, classe, type, cible, config_reponses FROM questions WHERE id = ?", (qid,))
                q_info = c.fetchone()
                q_meta_dict = dict(q_info) if q_info else None
                q_txt = q_info["texte"] if q_info else f"Question #{qid}"
                q_suj = q_info["sujet"] if q_info else ""
                sorted_axes = sorted(ax_vals.items(), key=lambda x: axis_order.get(x[0], 99))

                changes = {}
                if is_modification:
                    changed_parts = []
                    for k, new_v in sorted_axes:
                        old_v = old_ax_vals.get(k)
                        if old_v is not None and old_v != new_v:
                            changes[k] = {
                                "old": old_v,
                                "new": new_v,
                                "old_label": format_axis_answer_label(k, old_v, q_meta_dict),
                                "new_label": format_axis_answer_label(k, new_v, q_meta_dict)
                            }
                            changed_parts.append(f"{axis_labels.get(k, k)} : {format_axis_answer_label(k, old_v, q_meta_dict)} ➔ {format_axis_answer_label(k, new_v, q_meta_dict)}")
                        elif old_v is None:
                            changes[k] = {
                                "old": None,
                                "new": new_v,
                                "old_label": None,
                                "new_label": format_axis_answer_label(k, new_v, q_meta_dict)
                            }
                            changed_parts.append(f"{axis_labels.get(k, k)} : nouveau {format_axis_answer_label(k, new_v, q_meta_dict)}")

                    if changed_parts:
                        diff_str = " · ".join(changed_parts)
                        summ = f"Question #{qid} ({q_suj}) : {diff_str}" if q_suj else f"Question #{qid} : {diff_str}"
                    else:
                        vals_desc = [f"{axis_labels.get(k, k)} = {format_axis_answer_label(k, v, q_meta_dict)}" for k, v in sorted_axes]
                        vals_str = " · ".join(vals_desc)
                        summ = f"Question #{qid} ({q_suj}) : {vals_str}" if q_suj else f"Question #{qid} : {vals_str}"
                else:
                    vals_desc = [f"{axis_labels.get(k, k)} = {format_axis_answer_label(k, v, q_meta_dict)}" for k, v in sorted_axes]
                    vals_str = " · ".join(vals_desc)
                    summ = f"Question #{qid} ({q_suj}) : {vals_str}" if q_suj else f"Question #{qid} : {vals_str}"

                if input_mode == "voix":
                    summ += " [via Voix]"

                det = {
                    "question_id": qid,
                    "sujet": q_suj,
                    "classe": q_info["classe"] if q_info else None,
                    "type": q_info["type"] if q_info else None,
                    "nature": nature,
                    "input_mode": input_mode,
                    "axes": ax_vals,
                    "old_axes": old_ax_vals if is_modification else None,
                    "changes": changes if is_modification else None
                }
                log_user_action(c, profile_id, prof_pseudo, action_category=action_category, action_type="QUESTION_ANSWER", summary=summ, target_id=qid, target_label=q_txt, details=det, nature=nature)
                
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "saved": len(answers_list)})

        # Calcul d'affinité (Réservé aux Abonnés et Administrateurs)
        elif path == "/api/affinity/calculate":
            p1_id = data.get("profile1_id")
            p2_id = data.get("profile2_id")
            if not p1_id or not p2_id:
                conn.close()
                return self._send_json({"error": "profile1_id et profile2_id requis."}, 400)
            
            # Identifier qui effectue la demande de calcul
            current_user = self.get_current_user()
            user_role = None
            if current_user:
                user_role = current_user.get("role")
            
            # Requester explicite envoyé par le client si session non détectée
            requester_id = data.get("requester_id")
            if not user_role and requester_id:
                c.execute("SELECT role FROM profiles WHERE id = ?", (requester_id,))
                req_row = c.fetchone()
                if req_row and "role" in req_row.keys():
                    user_role = req_row["role"]

            # Fallback sur le premier profil sélectionné
            if not user_role:
                c.execute("SELECT role FROM profiles WHERE id = ?", (p1_id,))
                prof_row = c.fetchone()
                if prof_row and "role" in prof_row.keys():
                    user_role = prof_row["role"]
            
            user_role = user_role or "guest"
            simulated_role = data.get("simulated_role")
            if user_role == "admin" and simulated_role in ["subscriber", "guest"]:
                user_role = simulated_role

            if user_role not in ["subscriber", "admin"]:
                conn.close()
                return self._send_json({
                    "error": "ACCES_RESTREINT",
                    "message": "Le calculateur d'affinité est réservé aux membres abonnés et administrateurs. Contactez l'administrateur pour activer votre abonnement."
                }, 403)
            
            conn.close()
            allowed_classes = data.get("allowed_classes", None)
            result = calculate_affinity(p1_id, p2_id, allowed_classes)
            status = 200
            if "error" in result and result.get("error") == "FICHE_MANQUANTE":
                status = 400
            
            # Enregistrement dans l'historique réel d'administration
            if status == 200 and user_role == "admin":
                try:
                    conn_h = get_db()
                    c_h = conn_h.cursor()
                    p1_p = result.get("profile1", {}).get("pseudo") or f"Profil {p1_id}"
                    p2_p = result.get("profile2", {}).get("pseudo") or f"Profil {p2_id}"
                    score_glob = result.get("score_global", 0)
                    nb_communes = result.get("total_questions_communes", 0)
                    ident_c = result.get("identity_compatibility") or {}
                    lvl_c = ident_c.get("compatibility_level", "NON_EVALUE")
                    score_c = ident_c.get("compatibility_score", 0)
                    dist_km = result.get("distance_km")
                    res_json = json.dumps(result, ensure_ascii=False)
                    c_h.execute("""
                        INSERT INTO admin_match_history 
                        (requester_id, profile1_id, profile2_id, p1_pseudo, p2_pseudo, score_global, total_questions_communes, identity_compat_level, identity_compat_score, distance_km, result_json)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """, (requester_id or (current_user.get("id") if current_user else 1), p1_id, p2_id, p1_p, p2_p, score_glob, nb_communes, lvl_c, score_c, dist_km, res_json))
                    conn_h.commit()
                    new_hist_id = c_h.lastrowid
                    conn_h.close()
                    result["history_id"] = new_hist_id
                except Exception as ex:
                    print(f"[HISTORIQUE] Erreur sauvegarde historique : {ex}")

            return self._send_json(result, status)

        # Création d'une demande de match bilatérale
        elif path == "/api/match-requests":
            sender_id = data.get("sender_id")
            receiver_id = data.get("receiver_id")
            proposed_classes = data.get("proposed_classes", "ALL")
            if isinstance(proposed_classes, list):
                proposed_classes = json.dumps(proposed_classes)
            
            if not sender_id or not receiver_id:
                conn.close()
                return self._send_json({"error": "sender_id et receiver_id requis."}, 400)
            if int(sender_id) == int(receiver_id):
                conn.close()
                return self._send_json({"error": "Impossible d'envoyer une demande de match à soi-même."}, 400)
                
            # Vérifier rôles du demandeur et du destinataire
            c.execute("SELECT role FROM profiles WHERE id = ?", (sender_id,))
            p_sender = c.fetchone()
            if not p_sender or p_sender["role"] in ["guest", "admin"]:
                conn.close()
                return self._send_json({"error": "Les demandes de match sont réservées exclusivement aux membres Abonnés (hors administrateurs)."}, 403)

            c.execute("SELECT role FROM profiles WHERE id = ?", (receiver_id,))
            p_receiver = c.fetchone()
            if not p_receiver or p_receiver["role"] == "admin":
                conn.close()
                return self._send_json({"error": "Impossible d'envoyer une demande de match à un compte administrateur."}, 400)

            # Règle des 50% minimum par couple Jeu/Catégorie (demandeur ET récepteur) :
            # si aucun couple n'est éligible, le match porte uniquement sur les questions d'identité (Catégorie 8).
            elig = compute_category_completion_eligibility(c, int(sender_id), int(receiver_id), min_pct=50.0)
            eligible_pairs_set = set(elig.get("eligible_pairs") or [])
            eligible_classes_set = set(elig.get("eligible_classes") or [])

            def _is_scope_allowed(k):
                sk = str(k).strip()
                if ":" in sk:
                    return sk in eligible_pairs_set
                return sk.isdigit() and int(sk) in eligible_classes_set

            raw_prop = data.get("proposed_classes", "ALL")
            if raw_prop == "ALL":
                filtered_scopes = list(elig.get("eligible_pairs") or [])
            elif isinstance(raw_prop, list):
                filtered_scopes = [str(x).strip() if ":" in str(x) else int(x) for x in raw_prop if _is_scope_allowed(x)]
            elif isinstance(raw_prop, str):
                try:
                    parsed_prop = json.loads(raw_prop)
                    filtered_scopes = [str(x).strip() if ":" in str(x) else int(x) for x in parsed_prop if _is_scope_allowed(x)] if isinstance(parsed_prop, list) else list(elig.get("eligible_pairs") or [])
                except Exception:
                    filtered_scopes = list(elig.get("eligible_pairs") or [])
            else:
                filtered_scopes = list(elig.get("eligible_pairs") or [])
            identity_only_req = (len(filtered_scopes) == 0)
            proposed_classes = json.dumps(filtered_scopes)

            raw_prop_rest = data.get("proposed_restitution", "percentage")
            if isinstance(raw_prop_rest, dict):
                proposed_restitution = json.dumps({k: v for k, v in raw_prop_rest.items() if _is_scope_allowed(k)})
            elif isinstance(raw_prop_rest, str):
                proposed_restitution = raw_prop_rest.strip()
            else:
                proposed_restitution = "percentage"

            raw_ai_map = data.get("proposed_ai_classes") if isinstance(data.get("proposed_ai_classes"), dict) else {}
            raw_priv_map = data.get("proposed_private_classes") if isinstance(data.get("proposed_private_classes"), dict) else {}
            prop_ai_map = {str(k): bool(v) for k, v in raw_ai_map.items() if _is_scope_allowed(k)}
            prop_priv_map = {str(k): bool(v) for k, v in raw_priv_map.items() if _is_scope_allowed(k)}
            sender_allow_ai = 1 if (any(prop_ai_map.values()) and not identity_only_req) else 0
            prop_ai_str = json.dumps(prop_ai_map)
            prop_priv_str = json.dumps(prop_priv_map)

            c.execute("""
                INSERT INTO match_requests (
                    sender_id, receiver_id, status, proposed_classes, validated_classes,
                    proposed_restitution, validated_restitution, sender_allow_ai, receiver_allow_ai,
                    proposed_ai_classes, validated_ai_classes, proposed_private_classes, validated_private_classes
                )
                VALUES (?, ?, 'pending', ?, 'ALL', ?, ?, ?, 1, ?, '{}', ?, '{}')
            """, (sender_id, receiver_id, proposed_classes, proposed_restitution, proposed_restitution, sender_allow_ai, prop_ai_str, prop_priv_str))
            req_id = c.lastrowid

            # Audit log de la demande de match
            c.execute("SELECT pseudo FROM profiles WHERE id = ?", (receiver_id,))
            rec_row = c.fetchone()
            rec_pseudo = rec_row["pseudo"] if rec_row else f"Profil #{receiver_id}"
            log_user_action(c, sender_id, p_sender["pseudo"] if "pseudo" in p_sender.keys() else None, action_category="modification", action_type="MATCH_REQUEST", summary=f"Demande de match envoyée à {rec_pseudo}", target_id=req_id, target_label="Demande de match", details={"receiver_id": receiver_id, "receiver_pseudo": rec_pseudo, "proposed_classes": proposed_classes, "proposed_ai_classes": prop_ai_map, "proposed_private_classes": prop_priv_map})

            conn.commit()
            
            # Formatage de retour pour le client
            try:
                ret_prop_rest = json.loads(proposed_restitution) if proposed_restitution.startswith("{") else proposed_restitution
            except Exception:
                ret_prop_rest = proposed_restitution

            return self._send_json({
                "success": True,
                "id": req_id,
                "request_id": req_id,
                "proposed_classes": json.loads(proposed_classes) if proposed_classes != "ALL" else "ALL",
                "proposed_restitution": ret_prop_rest,
                "proposed_ai_classes": prop_ai_map,
                "proposed_private_classes": prop_priv_map,
                "message": "Demande de match transmise avec succès !"
            }, 201)

        # Match direct confidentiel / discret demandé par l'Administrateur (sans notification aux membres)
        elif path == "/api/admin/discreet-match":
            cur_u = self.get_current_user()
            user_role = cur_u.get("role") if cur_u else None
            admin_id = data.get("admin_id") or data.get("requester_id")
            if not user_role and admin_id:
                c.execute("SELECT role FROM profiles WHERE id = ?", (admin_id,))
                r_row = c.fetchone()
                if r_row and r_row["role"] == "admin":
                    user_role = "admin"
            if not user_role:
                c.execute("SELECT id FROM profiles WHERE role = 'admin' LIMIT 1")
                if c.fetchone():
                    user_role = "admin"

            if user_role != "admin":
                conn.close()
                return self._send_json({"error": "Action strictement réservée à l'administrateur."}, 403)

            p1_id = int(data.get("profile1_id", 0))
            p2_id = int(data.get("profile2_id", 0))
            if not p1_id or not p2_id or p1_id == p2_id:
                conn.close()
                return self._send_json({"error": "Deux profils distincts sont requis pour le match."}, 400)

            classes_to_calc = data.get("classes", "ALL")
            val_cl = None
            if classes_to_calc != "ALL":
                if isinstance(classes_to_calc, list):
                    val_cl = classes_to_calc
                elif isinstance(classes_to_calc, str):
                    try:
                        val_cl = json.loads(classes_to_calc)
                    except Exception:
                        val_cl = None

            raw_restitution = data.get("restitution", "detail")
            restitution_mode = raw_restitution
            if isinstance(raw_restitution, dict):
                restitution_str = json.dumps(raw_restitution)
            else:
                restitution_str = str(raw_restitution)

            try:
                aff_result = calculate_affinity(p1_id, p2_id, allowed_classes=val_cl, mode_restitution=restitution_mode)
            except Exception as e:
                conn.close()
                return self._send_json({"error": f"Erreur lors du calcul d'affinité: {e}"}, 500)

            res_json_str = json.dumps(aff_result, ensure_ascii=False) if aff_result else None
            cl_stored = json.dumps(val_cl) if val_cl else "ALL"

            c.execute("""
                INSERT INTO match_requests (
                    sender_id, receiver_id, status, proposed_classes, validated_classes,
                    proposed_restitution, validated_restitution, result_json, is_admin_discreet, responded_at
                )
                VALUES (?, ?, 'accepted', ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
            """, (p1_id, p2_id, cl_stored, cl_stored, restitution_str, restitution_str, res_json_str))
            req_id = c.lastrowid
            conn.commit()
            conn.close()

            return self._send_json({
                "success": True,
                "id": req_id,
                "request_id": req_id,
                "is_admin_discreet": 1,
                "affinity_result": aff_result,
                "message": "Match discret calculé et enregistré avec succès."
            }, 201)

        # Exploration IA d'un membre matché (Abonné) ou simulation confidentielle (Administrateur)
        # Test de connexion d'un fournisseur IA externe (Administrateur)
        elif path == "/api/admin/ai-config/test":
            conn.close()
            cur_u = self.get_current_user()
            if not cur_u or cur_u.get("role") != "admin":
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
            prov = str(data.get("provider") or "auto").strip().lower()
            req_model = str(data.get("model") or "").strip()
            req_key = str(data.get("api_key") or "").strip()

            rt = _resolve_ai_runtime_config(
                override_provider=prov,
                override_model=req_model or None,
                override_key=req_key or None
            )
            if prov == "affinity-local" or (rt["provider"] == "affinity-local" and prov in ("auto", "affinity-local")):
                return self._send_json({
                    "ok": True,
                    "provider": "affinity-local",
                    "engine": "affinity-local",
                    "engine_label": _AI_PROVIDERS_CATALOG["affinity-local"]["label"],
                    "latency_ms": 1,
                    "sample_reply": "Moteur IA local Affinity prêt et opérationnel (analyse sémantique locale sans clé API)."
                })
            if rt["provider"] == "affinity-local" or not rt["api_key"]:
                return self._send_json({
                    "ok": False,
                    "error": f"Aucune clé API trouvée pour « {prov} ». Saisissez une clé ou configurez la variable d'environnement correspondante."
                }, 400)

            import time
            t0 = time.time()
            txt, err = _call_external_llm_api(
                rt["provider"],
                rt["model"],
                rt["api_key"],
                "Tu es l'assistant Affinity. Réponds en français en une courte phrase.",
                [],
                "Confirme brièvement que la connexion IA est opérationnelle.",
                max_tokens=80
            )
            latency_ms = round((time.time() - t0) * 1000)
            if err:
                return self._send_json({"ok": False, "error": err, "latency_ms": latency_ms}, 502)
            return self._send_json({
                "ok": True,
                "provider": rt["provider"],
                "model": rt["model"],
                "engine": rt["engine_code"],
                "engine_label": rt["engine_label"],
                "latency_ms": latency_ms,
                "sample_reply": txt
            })

        # Gestion des questions proposées IA (Administrateur)
        elif path == "/api/admin/ai-suggested-questions":
            cur_u = self.get_current_user()
            if cur_u and cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
            tpl = str(data.get("template") or "").strip()
            if not tpl:
                conn.close()
                return self._send_json({"error": "Le libellé de la question proposée est obligatoire."}, 400)
            req_comp = 1 if data.get("requires_comparison") else 0
            is_act = 1 if data.get("is_active", True) else 0
            c.execute("SELECT COALESCE(MAX(sort_order), 0) as max_so FROM ai_suggested_questions")
            next_so = int(c.fetchone()["max_so"] or 0) + 10
            sort_ord = int(data.get("sort_order") or next_so)
            c.execute("""
                INSERT INTO ai_suggested_questions (template, requires_comparison, is_active, sort_order)
                VALUES (?, ?, ?, ?)
            """, (tpl, req_comp, is_act, sort_ord))
            new_id = c.lastrowid
            conn.commit()
            c.execute("SELECT * FROM ai_suggested_questions WHERE id = ?", (new_id,))
            item = dict(c.fetchone())
            conn.close()
            return self._send_json({"success": True, "item": item}, 201)

        elif path == "/api/affinity/ai-ask":
            conn.close()
            cur_u = self.get_current_user()
            if not cur_u:
                return self._send_json({"error": "Authentification requise pour utiliser l'assistant IA."}, 401)

            req_admin_mode = bool(data.get("admin_mode", False))
            question_txt = data.get("question", "")
            try:
                target_id = int(data.get("target_id") or 0)
            except (TypeError, ValueError):
                target_id = 0
            if not target_id:
                return self._send_json({"error": "Membre ciblé requis (target_id)."}, 400)

            match_id = data.get("match_id")
            conv_history = data.get("history")
            if cur_u.get("role") == "admin":
                if req_admin_mode:
                    partner_id = data.get("partner_id")
                    sim_classes = data.get("classes", "ALL")
                    sim_restitution = data.get("restitution", "detail")
                    res_payload, status_code = answer_ai_about_member(
                        target_id=target_id,
                        question=question_txt,
                        viewer_id=partner_id,
                        admin_mode=True,
                        sim_classes=sim_classes,
                        sim_restitution=sim_restitution,
                        actor_id=cur_u.get("id"),
                        history=conv_history
                    )
                else:
                    # Permet à l'admin en mode simulation de rôle d'incarner l'abonné viewer_id
                    sim_viewer = data.get("viewer_id") or cur_u.get("id")
                    res_payload, status_code = answer_ai_about_member(
                        target_id=target_id,
                        question=question_txt,
                        viewer_id=sim_viewer,
                        match_id=match_id,
                        admin_mode=False,
                        actor_id=cur_u.get("id"),
                        history=conv_history
                    )
                return self._send_json(res_payload, status_code)

            elif cur_u.get("role") == "subscriber":
                if req_admin_mode:
                    return self._send_json({"error": "La simulation superviseur est réservée aux administrateurs."}, 403)
                res_payload, status_code = answer_ai_about_member(
                    target_id=target_id,
                    question=question_txt,
                    viewer_id=cur_u.get("id"),
                    match_id=match_id,
                    admin_mode=False,
                    actor_id=cur_u.get("id"),
                    history=conv_history
                )
                return self._send_json(res_payload, status_code)

            else:
                return self._send_json({"error": "Fonctionnalité réservée aux membres abonnés ayant un match accepté."}, 403)

        # Rattachement ou détachement d'une question existante à une autre question (n_quest_lie)
        elif path.startswith("/api/questions/") and path.endswith("/attach"):
            try:
                qid = int(path.split("/")[3])
                raw_parent = data.get("n_quest_lie", 0)
                parent_id = int(raw_parent) if raw_parent not in (None, "", False) else 0
            except (ValueError, IndexError):
                conn.close()
                return self._send_json({"error": "Identifiant de question invalide."}, 400)

            c.execute("SELECT id, texte, classe, n_quest_lie, pack_id FROM questions WHERE id = ?", (qid,))
            target_q = c.fetchone()
            if not target_q:
                conn.close()
                return self._send_json({"error": "Question introuvable."}, 404)

            parent_q = None
            if parent_id > 0:
                if parent_id == qid:
                    conn.close()
                    return self._send_json({"error": "Une question ne peut pas être rattachée à elle-même."}, 400)

                c.execute("SELECT COUNT(*) FROM questions WHERE n_quest_lie = ? AND id != ?", (qid, qid))
                has_children = c.fetchone()[0] > 0
                if has_children:
                    conn.close()
                    return self._send_json({"error": "Cette question possède déjà des questions attachées : détachez-les d'abord avant de la rattacher à une autre question."}, 400)

                c.execute("SELECT id, texte, classe, n_quest_lie, pack_id FROM questions WHERE id = ?", (parent_id,))
                parent_q = c.fetchone()
                if not parent_q:
                    conn.close()
                    return self._send_json({"error": "La question cible sélectionnée est introuvable."}, 404)
                if parent_q["classe"] == 8 or target_q["classe"] == 8:
                    conn.close()
                    return self._send_json({"error": "Les questions de classe Identité (8) ne peuvent pas être rattachées comme sous-questions."}, 400)
                if parent_q["n_quest_lie"] and parent_q["n_quest_lie"] != 0 and parent_q["n_quest_lie"] != parent_id:
                    conn.close()
                    return self._send_json({"error": "Vous ne pouvez rattacher qu'à une question principale (et non à une question déjà attachée)."}, 400)
                target_pack_id = 2
                c.execute("UPDATE questions SET n_quest_lie = ?, pack_id = 2 WHERE id = ?", (parent_id, qid))
            else:
                target_pack_id = None
                c.execute("UPDATE questions SET n_quest_lie = 0 WHERE id = ?", (qid,))

            actor_id, actor_pseudo = resolve_audit_actor(self, c)
            summ = (
                f"Rattachement à #{parent_id} ({(parent_q['texte'] or '')[:80]}) [Jeu 2]"
                if parent_id > 0
                else "Détachement (redevient question principale)"
            )
            log_user_action(
                c, actor_id, actor_pseudo,
                action_category="modification",
                action_type="QUESTION_BANK_ATTACH",
                summary=summ,
                target_id=qid,
                target_label=target_q["texte"] or f"Question #{qid}",
                details={
                    "question_id": qid,
                    "old_n_quest_lie": target_q["n_quest_lie"] or 0,
                    "new_n_quest_lie": parent_id,
                    "old_pack_id": target_q["pack_id"],
                    "new_pack_id": target_pack_id if parent_id > 0 else target_q["pack_id"],
                    "parent_label": parent_q["texte"] if parent_q else None,
                },
                nature="Modification",
            )
            conn.commit()
            conn.close()
            msg = f"Question #{qid} rattachée à la question #{parent_id} (basculée dans Jeu 2)." if parent_id > 0 else f"Question #{qid} détachée (redevenue question principale)."
            return self._send_json({"success": True, "id": qid, "n_quest_lie": parent_id, "pack_id": target_pack_id, "message": msg})

        # Modification d'une question existante (POST fallback)
        elif path.startswith("/api/questions/") and len(path.split("/")) == 4:
            qid = int(path.split("/")[3])
            c.execute("SELECT * FROM questions WHERE id = ?", (qid,))
            old_q_row = c.fetchone()
            old_q = dict(old_q_row) if old_q_row else None
            n_quest_lie = int(data.get("n_quest_lie", 0))
            if n_quest_lie == qid:
                conn.close()
                return self._send_json({"error": "Une question ne peut pas être rattachée à elle-même."}, 400)
            raw_pack = data.get("pack_id")
            explicit_pack = int(raw_pack) if raw_pack not in (None, "") else None
            classe_edit_val = int(data.get("classe", 1))
            old_n_quest_lie = int(old_q.get("n_quest_lie") or 0) if old_q else 0
            # En Classe 8 (Identité), n_quest_lie est un lien miroir symétrique P <-> T (pas une hiérarchie parent/sous-question).
            if n_quest_lie > 0 and classe_edit_val != 8 and n_quest_lie != old_n_quest_lie:
                c.execute("SELECT COUNT(*) FROM questions WHERE n_quest_lie = ? AND id != ? AND classe != 8", (qid, qid))
                if c.fetchone()[0] > 0:
                    conn.close()
                    return self._send_json({"error": "Cette question possède déjà des questions attachées et ne peut pas être rattachée à une autre question."}, 400)
                c.execute("SELECT id, n_quest_lie, pack_id FROM questions WHERE id = ?", (n_quest_lie,))
                pq = c.fetchone()
                if not pq:
                    conn.close()
                    return self._send_json({"error": "Question parente introuvable."}, 404)
                if pq["n_quest_lie"] and pq["n_quest_lie"] != 0 and pq["n_quest_lie"] != n_quest_lie:
                    conn.close()
                    return self._send_json({"error": "La question cible doit être une question principale."}, 400)
                forced_pack_id = explicit_pack if explicit_pack is not None else 2
            elif n_quest_lie > 0 and classe_edit_val == 8:
                forced_pack_id = explicit_pack if explicit_pack is not None else 1
            else:
                forced_pack_id = explicit_pack

            if forced_pack_id is not None:
                c.execute("""
                    INSERT OR IGNORE INTO questions (id) VALUES (-999999)
                """)
                c.execute("DELETE FROM questions WHERE id = -999999")
                c.execute("""
                    UPDATE questions SET
                        thematique = ?,
                        sujet = ?,
                        classe = ?,
                        type = ?,
                        cible = ?,
                        texte = ?,
                        n_quest_lie = ?,
                        pack_id = ?
                    WHERE id = ?
                """, (
                    data.get("thematique", "").strip(),
                    data.get("sujet", "").strip(),
                    int(data.get("classe", 1)),
                    data.get("type", "MULTI"),
                    int(data.get("cible", 0)),
                    data.get("texte", "").strip(),
                    n_quest_lie,
                    int(forced_pack_id),
                    qid
                ))
            else:
                c.execute("""
                    UPDATE questions SET
                        thematique = ?,
                        sujet = ?,
                        classe = ?,
                        type = ?,
                        cible = ?,
                        texte = ?,
                        n_quest_lie = ?
                    WHERE id = ?
                """, (
                    data.get("thematique", "").strip(),
                    data.get("sujet", "").strip(),
                    int(data.get("classe", 1)),
                    data.get("type", "MULTI"),
                    int(data.get("cible", 0)),
                    data.get("texte", "").strip(),
                    n_quest_lie,
                    qid
                ))

            if old_q:
                c.execute("SELECT * FROM questions WHERE id = ?", (qid,))
                new_q_row = c.fetchone()
                new_q = dict(new_q_row) if new_q_row else {}
                diff = {}
                for fld in ("thematique", "sujet", "classe", "type", "cible", "texte", "n_quest_lie", "pack_id"):
                    if old_q.get(fld) != new_q.get(fld):
                        diff[fld] = {"old": old_q.get(fld), "new": new_q.get(fld)}
                actor_id, actor_pseudo = resolve_audit_actor(self, c)
                changed_keys = ", ".join(diff.keys()) if diff else "aucun champ"
                log_user_action(
                    c, actor_id, actor_pseudo,
                    action_category="modification",
                    action_type="QUESTION_BANK_UPDATE",
                    summary=f"Modification question #{qid} ({changed_keys})",
                    target_id=qid,
                    target_label=new_q.get("texte") or old_q.get("texte") or f"Question #{qid}",
                    details={"question_id": qid, "changes": diff},
                    nature="Modification",
                )

            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": "Question modifiée avec succès."})

        # Création de nouvelle question
        elif path == "/api/questions":
            cfg = data.get("config_reponses")
            cfg_str = json.dumps(cfg, ensure_ascii=False) if isinstance(cfg, (dict, list)) else (cfg if isinstance(cfg, str) else None)
            
            classe_val = int(data.get("classe", 1))
            type_val = data.get("type", "MULTI")
            if type_val == "MULTI":
                type_val = "M"
            n_quest_lie = int(data.get("n_quest_lie", 0))
            raw_pack = data.get("pack_id")
            pack_id_val = int(raw_pack) if raw_pack not in (None, "") else None
            if n_quest_lie > 0:
                c.execute("SELECT id, n_quest_lie, pack_id FROM questions WHERE id = ?", (n_quest_lie,))
                pq = c.fetchone()
                if not pq:
                    conn.close()
                    return self._send_json({"error": "Question parente introuvable."}, 404)
                if pq["n_quest_lie"] and pq["n_quest_lie"] != 0 and pq["n_quest_lie"] != n_quest_lie:
                    conn.close()
                    return self._send_json({"error": "La question cible doit être une question principale."}, 400)
                if pack_id_val is None:
                    pack_id_val = 1 if classe_val == 8 else 2
            if pack_id_val is None:
                pack_id_val = 1

            thematique_val = data.get("thematique", "Identité" if classe_val == 8 else "").strip()
            sujet_val = data.get("sujet", "Identité" if classe_val == 8 else "").strip()
            cible_val = int(data.get("cible", 0))
            texte_val = data.get("texte", "").strip()

            c.execute("""
                INSERT INTO questions (pack_id, cible, classe, thematique, sujet, type, texte, config_reponses, n_quest_lie)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                pack_id_val,
                cible_val,
                classe_val,
                thematique_val,
                sujet_val,
                type_val,
                texte_val,
                cfg_str,
                n_quest_lie
            ))
            qid = c.lastrowid
            actor_id, actor_pseudo = resolve_audit_actor(self, c)
            log_user_action(
                c, actor_id, actor_pseudo,
                action_category="reponse",
                action_type="QUESTION_BANK_CREATE",
                summary=f"Création question #{qid} (Jeu {pack_id_val}, Classe {classe_val}, Type {type_val}) : {texte_val[:120]}",
                target_id=qid,
                target_label=texte_val or f"Question #{qid}",
                details={
                    "question_id": qid,
                    "pack_id": pack_id_val,
                    "classe": classe_val,
                    "thematique": thematique_val,
                    "sujet": sujet_val,
                    "type": type_val,
                    "cible": cible_val,
                    "texte": texte_val,
                    "n_quest_lie": n_quest_lie,
                },
                nature="1ère saisie",
            )
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "id": qid, "message": "Question créée avec succès."}, 201)

        # Validation d'une question en attente (avec choix optionnel du jeu / pack et des questions attachées)
        elif path.startswith("/api/admin/questions/") and path.endswith("/validate"):
            parts = path.split("/")
            qid = int(parts[4])
            pack_id = data.get("pack_id")
            include_attached = bool(data.get("include_attached", False))
            c.execute("SELECT id, texte, pack_id, status FROM questions WHERE id = ?", (qid,))
            q_before = c.fetchone()
            if not q_before:
                conn.close()
                return self._send_json({"error": "Question introuvable."}, 404)

            if pack_id is not None:
                c.execute("UPDATE questions SET status = 'validated', pack_id = ? WHERE id = ?", (int(pack_id), qid))
            else:
                c.execute("UPDATE questions SET status = 'validated' WHERE id = ?", (qid,))

            attached_count = 0
            if include_attached:
                c.execute(
                    "UPDATE questions SET status = 'validated', pack_id = 2 WHERE n_quest_lie = ? AND id != ? AND classe != 8 AND status IN ('pending', 'pending_review')",
                    (qid, qid)
                )
                attached_count = c.rowcount

            total_val = 1 + attached_count
            actor_id, actor_pseudo = resolve_audit_actor(self, c)
            log_user_action(
                c, actor_id, actor_pseudo,
                action_category="modification",
                action_type="QUESTION_BANK_VALIDATE",
                summary=f"Validation question #{qid}" + (f" (+ {attached_count} attachée(s))" if attached_count > 0 else "") + (f" [Jeu {pack_id}]" if pack_id is not None else ""),
                target_id=qid,
                target_label=q_before["texte"] or f"Question #{qid}",
                details={
                    "question_id": qid,
                    "old_status": q_before["status"],
                    "new_status": "validated",
                    "pack_id": int(pack_id) if pack_id is not None else q_before["pack_id"],
                    "include_attached": include_attached,
                    "validated_count": total_val,
                },
                nature="Modification",
            )
            conn.commit()
            conn.close()
            msg = (
                f"Question #{qid} et ses {attached_count} question(s) attachée(s) validées avec succès !"
                if attached_count > 0
                else f"Question #{qid} validée et activée avec succès !"
            )
            return self._send_json({"success": True, "id": qid, "count": total_val, "message": msg})

        # Validation par lot de questions en attente (avec choix optionnel du jeu / pack)
        elif path == "/api/admin/questions/validate-batch":
            action = data.get("action", "")
            ids_list = data.get("ids", [])
            pack_id = data.get("pack_id")

            if action == "all":
                c.execute("SELECT id FROM questions WHERE status IN ('pending', 'pending_review')")
            elif action.startswith("classe_"):
                cl = int(action.split("_")[1])
                c.execute("SELECT id FROM questions WHERE status IN ('pending', 'pending_review') AND classe = ?", (cl,))
            elif ids_list:
                placeholders = ",".join("?" for _ in ids_list)
                c.execute(f"SELECT id FROM questions WHERE id IN ({placeholders})", tuple(ids_list))
            else:
                conn.close()
                return self._send_json({"error": "Action ou liste d'identifiants requise."}, 400)
            target_batch_ids = [r["id"] for r in c.fetchall()]

            if pack_id is not None:
                pack_val = int(pack_id)
                if action == "all":
                    c.execute("UPDATE questions SET status = 'validated', pack_id = CASE WHEN n_quest_lie > 0 AND n_quest_lie != id AND classe != 8 THEN 2 ELSE ? END WHERE status IN ('pending', 'pending_review')", (pack_val,))
                elif action.startswith("classe_"):
                    cl = int(action.split("_")[1])
                    c.execute("UPDATE questions SET status = 'validated', pack_id = CASE WHEN n_quest_lie > 0 AND n_quest_lie != id AND classe != 8 THEN 2 ELSE ? END WHERE status IN ('pending', 'pending_review') AND classe = ?", (pack_val, cl))
                elif ids_list:
                    placeholders = ",".join("?" for _ in ids_list)
                    c.execute(f"UPDATE questions SET status = 'validated', pack_id = CASE WHEN n_quest_lie > 0 AND n_quest_lie != id AND classe != 8 THEN 2 ELSE ? END WHERE id IN ({placeholders})", (pack_val,) + tuple(ids_list))
            else:
                if action == "all":
                    c.execute("UPDATE questions SET status = 'validated' WHERE status IN ('pending', 'pending_review')")
                elif action.startswith("classe_"):
                    cl = int(action.split("_")[1])
                    c.execute("UPDATE questions SET status = 'validated' WHERE status IN ('pending', 'pending_review') AND classe = ?", (cl,))
                elif ids_list:
                    placeholders = ",".join("?" for _ in ids_list)
                    c.execute(f"UPDATE questions SET status = 'validated' WHERE id IN ({placeholders})", tuple(ids_list))

            cnt = c.rowcount
            if cnt > 0:
                actor_id, actor_pseudo = resolve_audit_actor(self, c)
                log_user_action(
                    c, actor_id, actor_pseudo,
                    action_category="modification",
                    action_type="QUESTION_BANK_VALIDATE",
                    summary=f"Validation par lot ({cnt} question(s), filtre : {action})",
                    target_id=target_batch_ids[0] if len(target_batch_ids) == 1 else None,
                    target_label=f"Lot de {cnt} question(s)",
                    details={"action": action, "pack_id": pack_id, "validated_count": cnt, "question_ids": target_batch_ids},
                    nature="Modification",
                )
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "count": cnt, "message": f"{cnt} question(s) validée(s) avec succès !"})

        # Sauvegarde manuelle de la base locale
        elif path == "/api/admin/backup":
            conn.close()
            bkp = backup_local_db()
            if bkp:
                return self._send_json({"success": True, "message": "Sauvegarde de sécurité créée avec succès.", "file": os.path.basename(bkp)})
            return self._send_json({"error": "Échec lors de la création de la sauvegarde locale."}, 500)

        # Purge du journal d'audit / historique des actions utilisateurs
        elif path == "/api/admin/user-actions-history/purge":
            user = self.get_current_user()
            if user and user.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Action réservée à l'administrateur."}, 403)

            try:
                # S'assurer que la table et ses index existent bien
                init_user_actions_history_table(conn, c)

                mode = data.get("mode", "older_than_days")
                dry_run = bool(data.get("dry_run", False))
                create_backup = bool(data.get("create_backup", True))

                conditions = ["1=1"]
                params = []

                if mode == "all":
                    pass # 1=1 supprime tout
                elif mode == "older_than_days":
                    days = int(data.get("days", 30))
                    cutoff = (datetime.now() - timedelta(days=days)).strftime("%Y-%m-%d %H:%M:%S")
                    conditions.append("created_at < ?")
                    params.append(cutoff)
                elif mode == "date_before":
                    dt = str(data.get("date_before", "")).strip()
                    if len(dt) == 10:
                        dt += " 00:00:00"
                    conditions.append("created_at < ?")
                    params.append(dt)
                elif mode == "profile_id":
                    pid = int(data.get("profile_id"))
                    conditions.append("profile_id = ?")
                    params.append(pid)
                elif mode == "pseudo":
                    ps = str(data.get("pseudo", "")).strip()
                    conditions.append("(LOWER(pseudo) = LOWER(?) OR profile_id IN (SELECT id FROM profiles WHERE LOWER(pseudo) = LOWER(?)))")
                    params.extend([ps, ps])
                elif mode == "filtered":
                    filter_pseudo = data.get("pseudo")
                    filter_date_from = data.get("date_from")
                    filter_date_to = data.get("date_to")
                    filter_nature = data.get("nature")
                    filter_category = data.get("category")
                    filter_search = data.get("search")

                    if filter_pseudo and filter_pseudo.strip() and filter_pseudo.strip().lower() not in ("all", "tous"):
                        conditions.append("(LOWER(pseudo) LIKE ? OR profile_id IN (SELECT id FROM profiles WHERE LOWER(pseudo) LIKE ? OR LOWER(code_profil) LIKE ?))")
                        p_term = f"%{filter_pseudo.strip().lower()}%"
                        params.extend([p_term, p_term, p_term])

                    if filter_date_from and filter_date_from.strip():
                        df = filter_date_from.strip()
                        if len(df) == 10: df += " 00:00:00"
                        conditions.append("created_at >= ?")
                        params.append(df)

                    if filter_date_to and filter_date_to.strip():
                        dt = filter_date_to.strip()
                        if len(dt) == 10: dt += " 23:59:59"
                        conditions.append("created_at <= ?")
                        params.append(dt)

                    if not filter_nature and filter_category:
                        if filter_category.strip().lower() in ("reponse", "1ère saisie", "first_entry"):
                            filter_nature = "1ère saisie"
                        elif filter_category.strip().lower() in ("modification", "modif", "update"):
                            filter_nature = "Modification"

                    if filter_nature and filter_nature.strip() and filter_nature.strip().lower() not in ("all", "toutes", "tout"):
                        n_val = "1ère saisie" if ("1" in filter_nature.lower() or "rep" in filter_nature.lower()) else "Modification"
                        c_val = "reponse" if n_val == "1ère saisie" else "modification"
                        conditions.append("(nature = ? OR (nature IS NULL AND action_category = ?))")
                        params.extend([n_val, c_val])
                    elif filter_category and filter_category.strip() and filter_category.strip().lower() not in ("all", "toutes"):
                        conditions.append("action_category = ?")
                        params.append(filter_category.strip().lower())

                    if filter_search and filter_search.strip():
                        s_term = f"%{filter_search.strip().lower()}%"
                        conditions.append("(LOWER(summary) LIKE ? OR LOWER(target_label) LIKE ? OR LOWER(details_json) LIKE ?)")
                        params.extend([s_term, s_term, s_term])
                else:
                    conn.close()
                    return self._send_json({"error": "Mode de purge non reconnu."}, 400)

                where_clause = " AND ".join(conditions)

                # Comptage préalable
                c.execute(f"SELECT COUNT(*) as cnt FROM user_actions_history WHERE {where_clause}", tuple(params))
                matching_count = c.fetchone()["cnt"]

                if dry_run:
                    conn.close()
                    return self._send_json({
                        "success": True,
                        "dry_run": True,
                        "matching_count": matching_count
                    })

                backup_file = None
                if create_backup and matching_count > 0:
                    try:
                        backup_file = backup_local_db()
                    except Exception as bkp_err:
                        print(f"[PURGE BACKUP WARNING] {bkp_err}")

                c.execute(f"DELETE FROM user_actions_history WHERE {where_clause}", tuple(params))
                deleted_count = c.rowcount
                conn.commit()

                # Enregistrement de l'action de purge dans le journal d'audit
                admin_id = user["id"] if user else 1
                admin_pseudo = user["pseudo"] if user else "ar30960 (Admin)"
                log_user_action(
                    c, admin_id, admin_pseudo,
                    action_category="modification",
                    action_type="AUDIT_PURGE",
                    summary=f"Purge d'historique ({mode}) : {deleted_count} entrée(s) purgée(s)",
                    target_label="Journal d'audit",
                    details={"mode": mode, "deleted_count": deleted_count, "backup_created": bool(backup_file)}
                )
                conn.commit()
                conn.close()

                return self._send_json({
                    "success": True,
                    "deleted_count": deleted_count,
                    "backup_created": bool(backup_file),
                    "backup_file": os.path.basename(backup_file) if backup_file else None,
                    "message": f"Purge effectuée avec succès : {deleted_count} enregistrement(s) supprimé(s)."
                })
            except Exception as err:
                try:
                    conn.close()
                except Exception:
                    pass
                print(f"[PURGE ERROR] {err}")
                return self._send_json({"error": f"Erreur lors de la purge : {str(err)}"}, 500)

        # Mise à jour d'une question proposée IA (Administrateur)
        elif path.startswith("/api/admin/ai-suggested-questions/"):
            cur_u = self.get_current_user()
            if cur_u and cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
            sid = int(path.split("/")[4])
            c.execute("SELECT * FROM ai_suggested_questions WHERE id = ?", (sid,))
            existing = c.fetchone()
            if not existing:
                conn.close()
                return self._send_json({"error": "Question proposée introuvable."}, 404)
            tpl = str(data.get("template") if "template" in data else existing["template"]).strip()
            if not tpl:
                conn.close()
                return self._send_json({"error": "Le libellé ne peut pas être vide."}, 400)
            req_comp = 1 if (data.get("requires_comparison") if "requires_comparison" in data else existing["requires_comparison"]) else 0
            is_act = 1 if (data.get("is_active") if "is_active" in data else existing["is_active"]) else 0
            sort_ord = int(data.get("sort_order") if "sort_order" in data else existing["sort_order"])
            c.execute("""
                UPDATE ai_suggested_questions
                SET template = ?, requires_comparison = ?, is_active = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (tpl, req_comp, is_act, sort_ord, sid))
            conn.commit()
            c.execute("SELECT * FROM ai_suggested_questions WHERE id = ?", (sid,))
            item = dict(c.fetchone())
            conn.close()
            return self._send_json({"success": True, "item": item})

        # Enregistrement des paramètres IA (Administrateur)
        elif path == "/api/admin/ai-config":
            cur_u = self.get_current_user()
            if not cur_u or cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)

            prov = str(data.get("ai_provider") or "auto").strip().lower()
            allowed_provs = ("auto", "affinity-local", "gemini", "openai", "anthropic", "mistral", "groq")
            if prov not in allowed_provs:
                conn.close()
                return self._send_json({"error": f"Fournisseur IA invalide : {prov}"}, 400)

            c.execute("""
                INSERT INTO app_settings (key, value, updated_at) VALUES ('ai_provider', ?, CURRENT_TIMESTAMP)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
            """, (prov,))

            models_map = data.get("models") if isinstance(data.get("models"), dict) else {}
            for pid_key, mod_val in models_map.items():
                if pid_key in _AI_PROVIDERS_CATALOG and mod_val is not None:
                    c.execute("""
                        INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
                    """, (f"ai_model_{pid_key}", str(mod_val).strip()))

            keys_map = data.get("api_keys") if isinstance(data.get("api_keys"), dict) else {}
            for pid_key, key_val in keys_map.items():
                if pid_key in _AI_EXTERNAL_PRIORITY and isinstance(key_val, str) and key_val.strip():
                    c.execute("""
                        INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
                    """, (f"ai_api_key_{pid_key}", key_val.strip()))

            clear_keys = data.get("clear_keys") if isinstance(data.get("clear_keys"), list) else []
            for pid_key in clear_keys:
                if pid_key in _AI_EXTERNAL_PRIORITY:
                    c.execute("DELETE FROM app_settings WHERE key = ?", (f"ai_api_key_{pid_key}",))

            log_user_action(c, cur_u.get("id"), cur_u.get("pseudo"), action_category="modification", action_type="CONFIG_IA", summary=f"Configuration IA mise à jour (fournisseur : {prov})", target_label="Configuration IA", details={"ai_provider": prov, "models": models_map})
            conn.commit()
            conn.close()

            rt = _resolve_ai_runtime_config()
            return self._send_json({
                "ok": True,
                "ai_provider": prov,
                "active_provider": rt["provider"],
                "active_engine": rt["engine_code"],
                "active_engine_label": rt["engine_label"],
                "message": "Configuration IA enregistrée et activée."
            })

        # Suppression d'une demande en attente par l'administrateur (avec motif et notification aux profils concernés)
        elif path == "/api/admin/pending-items/delete":
            cur_u = self.get_current_user()
            if not cur_u or cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Action réservée aux administrateurs."}, 403)
            item_type = str(data.get("item_type") or "").strip().lower()
            reason = str(data.get("reason") or "").strip()
            try:
                item_id = int(data.get("item_id"))
            except (TypeError, ValueError):
                conn.close()
                return self._send_json({"error": "Identifiant de demande invalide."}, 400)
            admin_pseudo = cur_u.get("pseudo") or "Administrateur"
            notified_count = 0

            if item_type == "match":
                row = c.execute("""
                    SELECT mr.id, mr.sender_id, mr.receiver_id, mr.proposed_classes, mr.status,
                           s.pseudo as sender_pseudo, r.pseudo as receiver_pseudo
                    FROM match_requests mr
                    LEFT JOIN profiles s ON s.id = mr.sender_id
                    LEFT JOIN profiles r ON r.id = mr.receiver_id
                    WHERE mr.id = ?
                """, (item_id,)).fetchone()
                if not row:
                    conn.close()
                    return self._send_json({"error": "Demande de match introuvable."}, 404)
                sender_pseudo = row["sender_pseudo"] or f"Profil #{row['sender_id']}"
                receiver_pseudo = row["receiver_pseudo"] or f"Profil #{row['receiver_id']}"
                c.execute("DELETE FROM match_requests WHERE id = ?", (item_id,))
                for target_pid, summary_txt in (
                    (row["sender_id"], f"Votre demande de match envers {receiver_pseudo} a été supprimée par l'administrateur."),
                    (row["receiver_id"], f"La demande de match reçue de {sender_pseudo} a été supprimée par l'administrateur."),
                ):
                    if target_pid:
                        c.execute("""
                            INSERT INTO admin_deletion_notices (profile_id, item_type, title, summary, reason, deleted_by_pseudo)
                            VALUES (?, 'match', ?, ?, ?, ?)
                        """, (
                            target_pid,
                            f"Demande de match supprimée ({sender_pseudo} → {receiver_pseudo})",
                            summary_txt,
                            reason or None,
                            admin_pseudo,
                        ))
                        notified_count += 1
                log_user_action(
                    c, cur_u.get("id"), admin_pseudo,
                    action_category="suppression",
                    action_type="SUPPRESSION_MATCH_EN_ATTENTE",
                    summary=f"Suppression demande de match #{item_id} ({sender_pseudo} → {receiver_pseudo})" + (f" — Motif : {reason}" if reason else ""),
                    target_id=str(item_id),
                    target_label=f"{sender_pseudo} → {receiver_pseudo}",
                    details={"item_type": "match", "item_id": item_id, "reason": reason},
                )

            elif item_type == "access_request":
                row = c.execute("""
                    SELECT ar.id, ar.profile_id, ar.target_type, ar.target_value, ar.action_type,
                           p.pseudo
                    FROM admin_access_requests ar
                    LEFT JOIN profiles p ON p.id = ar.profile_id
                    WHERE ar.id = ?
                """, (item_id,)).fetchone()
                if not row:
                    conn.close()
                    return self._send_json({"error": "Demande d'accès introuvable."}, 404)
                is_revoke = (row["action_type"] == "revoke")
                lbl_kind = "Demande de retrait d'accès" if is_revoke else "Demande d'accès"
                target_lbl = f"Catégorie {row['target_value']}" if row["target_type"] == "classe" else (row["target_value"] or "")
                pseudo = row["pseudo"] or f"Profil #{row['profile_id']}"
                c.execute("DELETE FROM admin_access_requests WHERE id = ?", (item_id,))
                if row["profile_id"]:
                    c.execute("""
                        INSERT INTO admin_deletion_notices (profile_id, item_type, title, summary, reason, deleted_by_pseudo)
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, (
                        row["profile_id"],
                        "access_revoke" if is_revoke else "access_grant",
                        f"{lbl_kind} supprimée ({target_lbl})",
                        f"Votre {lbl_kind.lower()} pour « {target_lbl} » a été supprimée par l'administrateur.",
                        reason or None,
                        admin_pseudo,
                    ))
                    notified_count = 1
                log_user_action(
                    c, cur_u.get("id"), admin_pseudo,
                    action_category="suppression",
                    action_type="SUPPRESSION_DEMANDE_ACCES",
                    summary=f"Suppression {lbl_kind.lower()} #{item_id} de {pseudo} ({target_lbl})" + (f" — Motif : {reason}" if reason else ""),
                    target_id=str(item_id),
                    target_label=f"{pseudo} • {target_lbl}",
                    details={"item_type": "access_request", "item_id": item_id, "reason": reason},
                )

            elif item_type == "arbitrage_question":
                row = c.execute("SELECT id, texte FROM questions WHERE id = ? AND status = 'pending'", (item_id,)).fetchone()
                if not row:
                    conn.close()
                    return self._send_json({"error": "Question en arbitrage introuvable."}, 404)
                c.execute("DELETE FROM questions WHERE id = ? AND status = 'pending'", (item_id,))
                log_user_action(
                    c, cur_u.get("id"), admin_pseudo,
                    action_category="suppression",
                    action_type="SUPPRESSION_ARBITRAGE_QUESTION",
                    summary=f"Suppression proposition de question #{item_id}" + (f" — Motif : {reason}" if reason else ""),
                    target_id=str(item_id),
                    target_label=(row["texte"] or "")[:80],
                    details={"item_type": "arbitrage_question", "item_id": item_id, "reason": reason},
                )
            else:
                conn.close()
                return self._send_json({"error": f"Type de demande inconnu : {item_type}"}, 400)

            conn.commit()
            conn.close()
            return self._send_json({
                "ok": True,
                "notified_count": notified_count,
                "message": "Demande supprimée." + (" Les profils concernés ont été informés." if notified_count > 0 else "")
            })

        # Acquitter / masquer une notification de suppression admin pour un membre
        elif path.startswith("/api/admin-notices/") and path.endswith("/dismiss"):
            cur_u = self.get_current_user()
            try:
                nid = int(path.split("/")[3])
            except (ValueError, IndexError):
                conn.close()
                return self._send_json({"error": "Identifiant de notification invalide."}, 400)
            row = c.execute("SELECT id, profile_id FROM admin_deletion_notices WHERE id = ?", (nid,)).fetchone()
            if not row:
                conn.close()
                return self._send_json({"error": "Notification introuvable."}, 404)
            if cur_u and cur_u.get("role") != "admin" and int(cur_u.get("id") or 0) != int(row["profile_id"]):
                conn.close()
                return self._send_json({"error": "Action non autorisée."}, 403)
            c.execute("UPDATE admin_deletion_notices SET dismissed_at = CURRENT_TIMESTAMP WHERE id = ?", (nid,))
            conn.commit()
            conn.close()
            return self._send_json({"ok": True})

        # Enregistrement des paramètres de sécurité & session (Administrateur)
        elif path == "/api/admin/security-settings":
            cur_u = self.get_current_user()
            if not cur_u or cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
            raw_val = data.get("inactivity_timeout_minutes")
            try:
                timeout_min = int(raw_val)
            except (TypeError, ValueError):
                conn.close()
                return self._send_json({"error": "La durée d'inactivité doit être un nombre entier (en minutes)."}, 400)
            if timeout_min < 0 or timeout_min > 1440:
                conn.close()
                return self._send_json({"error": "La durée d'inactivité doit être comprise entre 0 et 1440 minutes (24h)."}, 400)
            c.execute("""
                INSERT INTO app_settings (key, value, updated_at) VALUES ('inactivity_timeout_minutes', ?, CURRENT_TIMESTAMP)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
            """, (str(timeout_min),))
            log_user_action(
                c, cur_u.get("id"), cur_u.get("pseudo"),
                action_category="modification",
                action_type="CONFIG_SECURITE",
                summary=f"Délai d'inactivité en production réglé sur {timeout_min} min" if timeout_min > 0 else "Déconnexion automatique pour inactivité désactivée",
                target_label="Sécurité & Session",
                details={"inactivity_timeout_minutes": timeout_min},
            )
            conn.commit()
            is_prod_req = self._is_production_request()
            conn.close()
            return self._send_json({
                "ok": True,
                "inactivity_timeout_minutes": timeout_min,
                "inactivity_timeout_active": bool(is_prod_req and timeout_min > 0),
                "is_production": is_prod_req,
                "message": "Paramètre de sécurité enregistré."
            })

        # Annulation d'une suppression de question(s) depuis le journal d'audit
        elif path.startswith("/api/admin/user-actions-history/") and path.endswith("/undo-delete"):
            cur_u = self.get_current_user()
            if cur_u and cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Action réservée aux administrateurs."}, 403)
            try:
                ahid = int(path.split("/")[4])
            except (ValueError, IndexError):
                conn.close()
                return self._send_json({"error": "Identifiant d'historique invalide."}, 400)

            c.execute("SELECT * FROM user_actions_history WHERE id = ?", (ahid,))
            h_row = c.fetchone()
            if not h_row:
                conn.close()
                return self._send_json({"error": "Entrée d'historique introuvable."}, 404)
            if h_row["action_type"] != "QUESTION_BANK_DELETE":
                conn.close()
                return self._send_json({"error": "Seules les suppressions de la banque de questions peuvent être annulées ici."}, 400)

            try:
                details = json.loads(h_row["details_json"]) if h_row["details_json"] else {}
            except Exception:
                details = {}

            if details.get("restored"):
                conn.close()
                return self._send_json({"error": "Cette suppression a déjà été annulée."}, 400)

            deleted_questions = details.get("deleted_questions") or []
            if not deleted_questions:
                conn.close()
                return self._send_json({"error": "Aucun instantané de question disponible pour cette suppression."}, 400)

            q_restored = restore_snapshot_rows(c, "questions", deleted_questions)
            a_restored = restore_snapshot_rows(c, "answers", details.get("deleted_answers") or [])
            s_restored = restore_snapshot_rows(c, "identity_answers_self", details.get("deleted_identity_self") or [])
            p_restored = restore_snapshot_rows(c, "identity_answers_partner", details.get("deleted_identity_partner") or [])

            reattached_cnt = 0
            parent_qid = details.get("deleted_question_id") or h_row["target_id"]
            if parent_qid and details.get("attached_mode") != "delete_all":
                for cid in (details.get("promoted_child_ids") or []):
                    c.execute(
                        "UPDATE questions SET n_quest_lie = ? WHERE id = ? AND (n_quest_lie IS NULL OR n_quest_lie = 0)",
                        (int(parent_qid), int(cid))
                    )
                    reattached_cnt += c.rowcount
                for mid in (details.get("mirror_cleared_ids") or []):
                    c.execute(
                        "UPDATE questions SET n_quest_lie = ? WHERE id = ? AND (n_quest_lie IS NULL OR n_quest_lie = 0)",
                        (int(parent_qid), int(mid))
                    )

            actor_id, actor_pseudo = resolve_audit_actor(self, c)
            now_utc_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            details["restored"] = True
            details["restored_at"] = now_utc_iso
            details["restored_by"] = actor_pseudo
            c.execute(
                "UPDATE user_actions_history SET details_json = ? WHERE id = ?",
                (json.dumps(details, ensure_ascii=False), ahid)
            )

            log_user_action(
                c, actor_id, actor_pseudo,
                action_category="modification",
                action_type="QUESTION_BANK_RESTORE",
                summary=f"Annulation suppression #{ahid} : {q_restored} question(s) et {a_restored} réponse(s) restaurée(s)" + (f", {reattached_cnt} rattachement(s) rétabli(s)" if reattached_cnt else ""),
                target_id=h_row["target_id"],
                target_label=h_row["target_label"] or f"Question #{parent_qid}",
                details={
                    "source_history_id": ahid,
                    "restored_questions_count": q_restored,
                    "restored_answers_count": a_restored,
                    "restored_self_count": s_restored,
                    "restored_partner_count": p_restored,
                    "reattached_children_count": reattached_cnt,
                    "restored_question_ids": [q.get("id") for q in deleted_questions],
                },
                nature="Modification",
            )
            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "source_history_id": ahid,
                "restored_questions": q_restored,
                "restored_answers": a_restored,
                "reattached_children": reattached_cnt,
                "message": f"Restauration réussie : {q_restored} question(s) et {a_restored} réponse(s) remises en base."
            })

        conn.close()
        return self._send_json({"error": "Endpoint non trouvé"}, 404)

    def _recognize_voice_wav(self, audio_b64, choices_list=None):
        """Reconnaît la parole française dans un flux WAV PCM via System.Speech (Windows fr-FR)."""
        if not audio_b64:
            return {"ok": False, "error": "Audio vide"}
        try:
            raw_wav = base64.b64decode(audio_b64)
        except Exception:
            return {"ok": False, "error": "Encodage audio invalide"}

        tmp_fd, tmp_path = tempfile.mkstemp(suffix=".wav", prefix="affinity_voice_")
        try:
            with os.fdopen(tmp_fd, "wb") as f:
                f.write(raw_wav)

            return recognize_wav_with_windows_worker(tmp_path, choices_list or [])
        finally:
            try:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)
            except Exception:
                pass

    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        
        content_length = int(self.headers.get('Content-Length', 0))
        body = self.rfile.read(content_length).decode('utf-8')
        data = json.loads(body) if body else {}
        
        conn = get_db()
        c = conn.cursor()
        
        # Mise à jour du rôle d'un profil (Attribution par Administrateur)
        if path.startswith("/api/profiles/") and path.endswith("/role"):
            pid = int(path.split("/")[3])
            new_role = data.get("role", "").strip().lower()
            if new_role not in ["admin", "subscriber", "guest"]:
                conn.close()
                return self._send_json({"error": "Rôle invalide. Rôles permis : admin, subscriber, guest"}, 400)
            
            c.execute("UPDATE profiles SET role = ? WHERE id = ?", (new_role, pid))
            if c.rowcount == 0:
                conn.close()
                return self._send_json({"error": "Profil introuvable."}, 404)
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "message": f"Rôle mis à jour avec succès : {new_role}", "role": new_role})

        # Mise à jour des autorisations de questionnaires (Packs, Classes, Types) par Administrateur
        elif path.startswith("/api/profiles/") and path.endswith("/question-access"):
            pid = int(path.split("/")[3])
            raw_packs = parse_access_list(data.get("allowed_packs", "ALL"))
            raw_classes = parse_access_list(data.get("allowed_classes", "ALL"))
            raw_types = parse_types_list(data.get("allowed_types", "ALL"))

            str_packs = json.dumps(raw_packs) if isinstance(raw_packs, list) else "ALL"
            str_classes = json.dumps(raw_classes) if isinstance(raw_classes, list) else "ALL"
            str_types = json.dumps(raw_types) if isinstance(raw_types, list) else "ALL"

            c.execute("""
                INSERT INTO profile_question_access (profile_id, allowed_packs, allowed_classes, allowed_types, updated_at)
                VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(profile_id) DO UPDATE SET
                    allowed_packs = excluded.allowed_packs,
                    allowed_classes = excluded.allowed_classes,
                    allowed_types = excluded.allowed_types,
                    updated_at = CURRENT_TIMESTAMP
            """, (pid, str_packs, str_classes, str_types))
            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "message": "Périmètre de questionnaires mis à jour avec succès.",
                "question_access": {
                    "profile_id": pid,
                    "allowed_packs": raw_packs,
                    "allowed_classes": raw_classes,
                    "allowed_types": raw_types
                }
            })

        # Réponse à une demande de match (Acceptation / Refus avec classes convenues et mode de restitution)
        elif path.startswith("/api/match-requests/") and path.endswith("/respond"):
            req_id = int(path.split("/")[3])
            action = data.get("action", "").lower()
            validated_classes = data.get("validated_classes", "ALL")
            if isinstance(validated_classes, list):
                validated_classes = json.dumps(validated_classes)
            raw_val_rest = data.get("validated_restitution", "percentage")
            if isinstance(raw_val_rest, dict):
                validated_restitution = json.dumps(raw_val_rest)
            elif isinstance(raw_val_rest, str):
                validated_restitution = raw_val_rest.strip()
            else:
                validated_restitution = "percentage"
                
            new_status = "accepted" if action in ("accept", "accepted") else "declined"
            aff_result = None

            val_ai_map = _parse_class_bool_map(data.get("validated_ai_classes"))
            val_priv_map = _parse_class_bool_map(data.get("validated_private_classes"))
            val_ai_str = json.dumps(val_ai_map)
            val_priv_str = json.dumps(val_priv_map)

            if new_status == "accepted":
                c.execute("SELECT sender_id, receiver_id FROM match_requests WHERE id = ?", (req_id,))
                row = c.fetchone()
                if not row:
                    conn.close()
                    return self._send_json({"error": "Demande de match introuvable."}, 404)
                s_id, r_id = row
                val_cl = None
                try:
                    val_cl = json.loads(validated_classes) if validated_classes != "ALL" else None
                except:
                    pass
                try:
                    val_rest_eval = json.loads(validated_restitution) if validated_restitution.startswith("{") else validated_restitution
                except Exception:
                    val_rest_eval = validated_restitution

                try:
                    aff_result = calculate_affinity(s_id, r_id, allowed_classes=val_cl, mode_restitution=val_rest_eval)
                except Exception as calc_err:
                    print(f"[ERREUR MATCH] Échec du calcul d'affinité lors de la réponse au match {req_id}: {calc_err}")
                    aff_result = None

                res_json_str = json.dumps(aff_result, ensure_ascii=False) if aff_result else None
                if "receiver_allow_ai" in data:
                    receiver_allow_ai = 1 if data.get("receiver_allow_ai") else 0
                elif val_ai_map:
                    receiver_allow_ai = 1 if any(val_ai_map.values()) else 0
                else:
                    receiver_allow_ai = 1

                c.execute("""
                    UPDATE match_requests
                    SET status = ?, validated_classes = ?, validated_restitution = ?, result_json = ?,
                        receiver_allow_ai = ?, validated_ai_classes = ?, validated_private_classes = ?,
                        responded_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                """, (new_status, validated_classes, validated_restitution, res_json_str, receiver_allow_ai, val_ai_str, val_priv_str, req_id))

                if aff_result:
                    aff_result = _mask_affinity_private_answers(aff_result, r_id, s_id, r_id, val_priv_map, c=c)
            else:
                c.execute("""
                    UPDATE match_requests
                    SET status = ?, responded_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                """, (new_status, req_id))

            if c.rowcount == 0:
                conn.close()
                return self._send_json({"error": "Demande de match introuvable."}, 404)

            # Audit log de la réponse au match
            c.execute("SELECT sender_id, receiver_id FROM match_requests WHERE id = ?", (req_id,))
            mr_info = c.fetchone()
            if mr_info:
                resp_label = "acceptée" if new_status == "accepted" else "déclinée"
                log_user_action(c, mr_info["receiver_id"], None, action_category="modification", action_type="MATCH_REQUEST", summary=f"Demande de match #{req_id} {resp_label}", target_id=req_id, target_label="Demande de match", details={"status": new_status, "validated_classes": validated_classes, "validated_ai_classes": val_ai_map, "validated_private_classes": val_priv_map})

            conn.commit()
            conn.close()

            val_cl_parsed = json.loads(validated_classes) if validated_classes != "ALL" else "ALL"
            try:
                val_rest_ret = json.loads(validated_restitution) if validated_restitution.startswith("{") else validated_restitution
            except Exception:
                val_rest_ret = validated_restitution
            resp_data = {
                "success": True,
                "status": new_status,
                "validated_classes": val_cl_parsed,
                "validated_restitution": val_rest_ret,
                "validated_ai_classes": val_ai_map,
                "validated_private_classes": val_priv_map,
                "message": f"Demande de match {new_status} avec succès."
            }
            if aff_result:
                resp_data["affinity_result"] = aff_result
            return self._send_json(resp_data)

        # Réponse administrateur par lot aux demandes d'accès (Approbation de toutes les demandes en attente)
        elif path == "/api/admin/access-requests/batch-respond":
            action = data.get("action", "approved").lower()
            new_status = "approved" if action in ("approve", "approved") else "rejected"
            
            c.execute("SELECT id FROM admin_access_requests WHERE status = 'pending'")
            req_rows = c.fetchall()
            updated_count = 0
            
            for row in req_rows:
                rid = row["id"]
                c.execute("SELECT * FROM admin_access_requests WHERE id = ?", (rid,))
                req = c.fetchone()
                if not req:
                    continue
                
                c.execute("""
                    UPDATE admin_access_requests
                    SET status = ?, responded_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                """, (new_status, rid))
                
                if new_status == "approved":
                    apply_approved_access_request(c, req)
                updated_count += 1
                
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "count": updated_count, "message": f"{updated_count} demande(s) traitée(s) avec succès."})

        # Réponse administrateur à une demande d'accès unitaire (Approbation / Refus)
        elif path.startswith("/api/access-requests/") and path.endswith("/respond"):
            req_id = int(path.split("/")[3])
            action = data.get("action", "").lower()
            new_status = "approved" if action in ("approve", "approved") else "rejected"

            c.execute("SELECT * FROM admin_access_requests WHERE id = ?", (req_id,))
            req = c.fetchone()
            if not req:
                conn.close()
                return self._send_json({"error": "Demande introuvable."}, 404)

            c.execute("""
                UPDATE admin_access_requests
                SET status = ?, responded_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (new_status, req_id))

            # Si approuvée, accorder ou retirer automatiquement le droit dans profile_question_access
            if new_status == "approved":
                apply_approved_access_request(c, req)

            conn.commit()
            conn.close()
            return self._send_json({"success": True, "status": new_status, "message": f"Demande {new_status} avec succès."})

        elif path.startswith("/api/questions/"):
            qid = int(path.split("/")[3])
            c.execute("SELECT * FROM questions WHERE id = ?", (qid,))
            old_q_row = c.fetchone()
            old_q = dict(old_q_row) if old_q_row else None
            cfg = data.get("config_reponses")
            cfg_str = json.dumps(cfg, ensure_ascii=False) if isinstance(cfg, (dict, list)) else (cfg if isinstance(cfg, str) else None)
            
            classe_val = int(data.get("classe", 1))
            type_val = data.get("type", "MULTI")
            if type_val == "MULTI":
                type_val = "M"
            n_quest_lie = int(data.get("n_quest_lie", 0))
            forced_put_pack = None
            if n_quest_lie == qid:
                conn.close()
                return self._send_json({"error": "Une question ne peut pas être rattachée à elle-même."}, 400)
            raw_put_pack = data.get("pack_id")
            explicit_put_pack = int(raw_put_pack) if raw_put_pack not in (None, "") else None
            old_put_lie = int(old_q.get("n_quest_lie") or 0) if old_q else 0
            # En Classe 8 (Identité), n_quest_lie est un lien miroir symétrique P <-> T (pas une hiérarchie parent/sous-question).
            if n_quest_lie > 0 and classe_val != 8 and n_quest_lie != old_put_lie:
                c.execute("SELECT COUNT(*) FROM questions WHERE n_quest_lie = ? AND id != ? AND classe != 8", (qid, qid))
                if c.fetchone()[0] > 0:
                    conn.close()
                    return self._send_json({"error": "Cette question possède déjà des questions attachées et ne peut pas être rattachée à une autre question."}, 400)
                c.execute("SELECT id, n_quest_lie, pack_id FROM questions WHERE id = ?", (n_quest_lie,))
                pq = c.fetchone()
                if not pq:
                    conn.close()
                    return self._send_json({"error": "Question parente introuvable."}, 404)
                if pq["n_quest_lie"] and pq["n_quest_lie"] != 0 and pq["n_quest_lie"] != n_quest_lie:
                    conn.close()
                    return self._send_json({"error": "La question cible doit être une question principale."}, 400)
                forced_put_pack = explicit_put_pack if explicit_put_pack is not None else 2
            elif n_quest_lie > 0 and classe_val == 8:
                forced_put_pack = explicit_put_pack if explicit_put_pack is not None else 1
            elif explicit_put_pack is not None:
                forced_put_pack = explicit_put_pack

            thematique_val = data.get("thematique", "Identité" if classe_val == 8 else "").strip()
            sujet_val = data.get("sujet", "Identité" if classe_val == 8 else "").strip()
            cible_val = int(data.get("cible", 0))
            texte_val = data.get("texte", "").strip()
            propagate_attached = bool(data.get("propagate_attached", False))
            propagate_fields = data.get("propagate_fields")

            if forced_put_pack is not None:
                c.execute("""
                    UPDATE questions SET
                        thematique = ?,
                        sujet = ?,
                        classe = ?,
                        type = ?,
                        cible = ?,
                        texte = ?,
                        config_reponses = ?,
                        n_quest_lie = ?,
                        pack_id = ?
                    WHERE id = ?
                """, (
                    thematique_val,
                    sujet_val,
                    classe_val,
                    type_val,
                    cible_val,
                    texte_val,
                    cfg_str,
                    n_quest_lie,
                    forced_put_pack,
                    qid
                ))
            else:
                c.execute("""
                    UPDATE questions SET
                        thematique = ?,
                        sujet = ?,
                        classe = ?,
                        type = ?,
                        cible = ?,
                        texte = ?,
                        config_reponses = ?,
                        n_quest_lie = ?
                    WHERE id = ?
                """, (
                    thematique_val,
                    sujet_val,
                    classe_val,
                    type_val,
                    cible_val,
                    texte_val,
                    cfg_str,
                    n_quest_lie,
                    qid
                ))

            updated_attached_count = 0
            if propagate_attached and n_quest_lie == 0:
                allowed_group_values = {
                    "thematique": thematique_val,
                    "sujet": sujet_val,
                    "classe": classe_val,
                    "cible": cible_val
                }
                if isinstance(propagate_fields, list) and len(propagate_fields) > 0:
                    fields_to_apply = [f for f in propagate_fields if f in allowed_group_values]
                else:
                    fields_to_apply = list(allowed_group_values.keys())

                if fields_to_apply:
                    set_clauses = ", ".join(f"{f} = ?" for f in fields_to_apply)
                    params = [allowed_group_values[f] for f in fields_to_apply] + [qid, qid]
                    c.execute(f"UPDATE questions SET {set_clauses} WHERE n_quest_lie = ? AND id != ?", params)
                    updated_attached_count = c.rowcount

            if old_q:
                c.execute("SELECT * FROM questions WHERE id = ?", (qid,))
                new_q_row = c.fetchone()
                new_q = dict(new_q_row) if new_q_row else {}
                diff = {}
                for fld in ("thematique", "sujet", "classe", "type", "cible", "texte", "n_quest_lie", "pack_id", "config_reponses"):
                    if old_q.get(fld) != new_q.get(fld):
                        diff[fld] = {"old": old_q.get(fld), "new": new_q.get(fld)}
                actor_id, actor_pseudo = resolve_audit_actor(self, c)
                changed_keys = ", ".join(diff.keys()) if diff else "aucun champ"
                summ = f"Modification question #{qid} ({changed_keys})"
                if updated_attached_count > 0:
                    summ += f" + {updated_attached_count} attachée(s) mise(s) à jour"
                log_user_action(
                    c, actor_id, actor_pseudo,
                    action_category="modification",
                    action_type="QUESTION_BANK_UPDATE",
                    summary=summ,
                    target_id=qid,
                    target_label=new_q.get("texte") or old_q.get("texte") or f"Question #{qid}",
                    details={
                        "question_id": qid,
                        "changes": diff,
                        "propagate_attached": propagate_attached,
                        "propagate_fields": propagate_fields,
                        "updated_attached_count": updated_attached_count,
                    },
                    nature="Modification",
                )

            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "updated_attached_count": updated_attached_count,
                "message": "Question modifiée avec succès."
            })

        # Mise à jour de l'explication complémentaire attachée à une réponse d'un membre
        elif path == "/api/answers/note":
            pid = int(data.get("profile_id") or 0)
            qid = int(data.get("question_id") or 0)
            note_txt = (data.get("note") or "").strip()[:1000]
            cur_u = self.get_current_user()
            if cur_u and cur_u.get("role") != "admin" and int(cur_u.get("id")) != pid:
                conn.close()
                return self._send_json({"error": "Action non autorisée pour ce profil."}, 403)
            if not pid or not qid:
                conn.close()
                return self._send_json({"error": "profile_id et question_id requis."}, 400)
            if note_txt:
                c.execute("""
                    INSERT INTO answer_notes (profile_id, question_id, note, updated_at)
                    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                    ON CONFLICT(profile_id, question_id) DO UPDATE SET
                        note = excluded.note,
                        updated_at = CURRENT_TIMESTAMP
                """, (pid, qid, note_txt))
            else:
                c.execute("DELETE FROM answer_notes WHERE profile_id = ? AND question_id = ?", (pid, qid))
            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "profile_id": pid,
                "question_id": qid,
                "note": note_txt
            })

        # Mise à jour du caractère privé d'une question répondue par un membre
        elif path == "/api/answers/privacy":
            pid = int(data.get("profile_id") or 0)
            qid = int(data.get("question_id") or 0)
            is_priv = 1 if data.get("is_private") else 0
            if not pid or not qid:
                conn.close()
                return self._send_json({"error": "profile_id et question_id requis."}, 400)
            c.execute("""
                UPDATE answers SET is_private = ?
                WHERE profile_id = ? AND question_id = ?
            """, (is_priv, pid, qid))
            updated = c.rowcount
            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "profile_id": pid,
                "question_id": qid,
                "is_private": bool(is_priv),
                "updated_rows": updated
            })

        # Activation / désactivation de l'autorisation de pose de questions IA sur un match accepté
        elif path.startswith("/api/match-requests/") and path.endswith("/ai-permission"):
            req_id = int(path.split("/")[3])
            pid = int(data.get("profile_id") or 0)
            allow_ai = 1 if data.get("allow_ai") else 0
            cur_u = self.get_current_user()
            if cur_u and cur_u.get("role") != "admin":
                pid = int(cur_u.get("id"))
            if not pid:
                conn.close()
                return self._send_json({"error": "profile_id requis."}, 400)

            c.execute("SELECT sender_id, receiver_id, validated_classes, validated_ai_classes FROM match_requests WHERE id = ?", (req_id,))
            mr = c.fetchone()
            if not mr:
                conn.close()
                return self._send_json({"error": "Match introuvable."}, 404)
            if int(mr["sender_id"]) == pid:
                c.execute("UPDATE match_requests SET sender_allow_ai = ? WHERE id = ?", (allow_ai, req_id))
            elif int(mr["receiver_id"]) == pid:
                # Mettre aussi à jour validated_ai_classes pour que r["i_allow_ai"] reflète immédiatement le choix
                try:
                    raw_vc = json.loads(mr["validated_classes"]) if mr["validated_classes"] and mr["validated_classes"] != "ALL" else [1, 2, 3, 4, 5, 9]
                    vc_list = raw_vc if isinstance(raw_vc, list) else [1, 2, 3, 4, 5, 9]
                except Exception:
                    vc_list = [1, 2, 3, 4, 5, 9]
                try:
                    vai_map = json.loads(mr["validated_ai_classes"]) if mr["validated_ai_classes"] else {}
                    if not isinstance(vai_map, dict):
                        vai_map = {}
                except Exception:
                    vai_map = {}
                if allow_ai == 1:
                    if not vai_map or not any(vai_map.values()):
                        vai_map = {str(cl): True for cl in vc_list}
                else:
                    vai_map = {str(cl): False for cl in (list(vai_map.keys()) or vc_list)}
                c.execute(
                    "UPDATE match_requests SET receiver_allow_ai = ?, validated_ai_classes = ? WHERE id = ?",
                    (allow_ai, json.dumps(vai_map), req_id),
                )
            else:
                conn.close()
                return self._send_json({"error": "Ce profil ne fait pas partie de ce match."}, 403)
            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "request_id": req_id,
                "allow_ai": bool(allow_ai)
            })

        # Mise à jour d'une question proposée IA (Administrateur)
        elif path.startswith("/api/admin/ai-suggested-questions/"):
            cur_u = self.get_current_user()
            if cur_u and cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
            sid = int(path.split("/")[4])
            c.execute("SELECT * FROM ai_suggested_questions WHERE id = ?", (sid,))
            existing = c.fetchone()
            if not existing:
                conn.close()
                return self._send_json({"error": "Question proposée introuvable."}, 404)
            tpl = str(data.get("template") if "template" in data else existing["template"]).strip()
            if not tpl:
                conn.close()
                return self._send_json({"error": "Le libellé ne peut pas être vide."}, 400)
            req_comp = 1 if (data.get("requires_comparison") if "requires_comparison" in data else existing["requires_comparison"]) else 0
            is_act = 1 if (data.get("is_active") if "is_active" in data else existing["is_active"]) else 0
            sort_ord = int(data.get("sort_order") if "sort_order" in data else existing["sort_order"])
            c.execute("""
                UPDATE ai_suggested_questions
                SET template = ?, requires_comparison = ?, is_active = ?, sort_order = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            """, (tpl, req_comp, is_act, sort_ord, sid))
            conn.commit()
            c.execute("SELECT * FROM ai_suggested_questions WHERE id = ?", (sid,))
            item = dict(c.fetchone())
            conn.close()
            return self._send_json({"success": True, "item": item})

        # Enregistrement des paramètres IA (Administrateur)
        elif path == "/api/admin/ai-config":
            cur_u = self.get_current_user()
            if not cur_u or cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)

            prov = str(data.get("ai_provider") or "auto").strip().lower()
            allowed_provs = ("auto", "affinity-local", "gemini", "openai", "anthropic", "mistral", "groq")
            if prov not in allowed_provs:
                conn.close()
                return self._send_json({"error": f"Fournisseur IA invalide : {prov}"}, 400)

            c.execute("""
                INSERT INTO app_settings (key, value, updated_at) VALUES ('ai_provider', ?, CURRENT_TIMESTAMP)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
            """, (prov,))

            models_map = data.get("models") if isinstance(data.get("models"), dict) else {}
            for pid_key, mod_val in models_map.items():
                if pid_key in _AI_PROVIDERS_CATALOG and mod_val is not None:
                    c.execute("""
                        INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
                    """, (f"ai_model_{pid_key}", str(mod_val).strip()))

            keys_map = data.get("api_keys") if isinstance(data.get("api_keys"), dict) else {}
            for pid_key, key_val in keys_map.items():
                if pid_key in _AI_EXTERNAL_PRIORITY and isinstance(key_val, str) and key_val.strip():
                    c.execute("""
                        INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
                    """, (f"ai_api_key_{pid_key}", key_val.strip()))

            clear_keys = data.get("clear_keys") if isinstance(data.get("clear_keys"), list) else []
            for pid_key in clear_keys:
                if pid_key in _AI_EXTERNAL_PRIORITY:
                    c.execute("DELETE FROM app_settings WHERE key = ?", (f"ai_api_key_{pid_key}",))

            log_user_action(c, cur_u.get("id"), cur_u.get("pseudo"), action_category="modification", action_type="CONFIG_IA", summary=f"Configuration IA mise à jour (fournisseur : {prov})", target_label="Configuration IA", details={"ai_provider": prov, "models": models_map})
            conn.commit()
            conn.close()

            rt = _resolve_ai_runtime_config()
            return self._send_json({
                "ok": True,
                "ai_provider": prov,
                "active_provider": rt["provider"],
                "active_engine": rt["engine_code"],
                "active_engine_label": rt["engine_label"],
                "message": "Configuration IA enregistrée et activée."
            })

        # Suppression d'une demande en attente par l'administrateur (avec motif et notification aux profils concernés)
        elif path == "/api/admin/pending-items/delete":
            cur_u = self.get_current_user()
            if not cur_u or cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Action réservée aux administrateurs."}, 403)
            item_type = str(data.get("item_type") or "").strip().lower()
            reason = str(data.get("reason") or "").strip()
            try:
                item_id = int(data.get("item_id"))
            except (TypeError, ValueError):
                conn.close()
                return self._send_json({"error": "Identifiant de demande invalide."}, 400)
            admin_pseudo = cur_u.get("pseudo") or "Administrateur"
            notified_count = 0

            if item_type == "match":
                row = c.execute("""
                    SELECT mr.id, mr.sender_id, mr.receiver_id, mr.proposed_classes, mr.status,
                           s.pseudo as sender_pseudo, r.pseudo as receiver_pseudo
                    FROM match_requests mr
                    LEFT JOIN profiles s ON s.id = mr.sender_id
                    LEFT JOIN profiles r ON r.id = mr.receiver_id
                    WHERE mr.id = ?
                """, (item_id,)).fetchone()
                if not row:
                    conn.close()
                    return self._send_json({"error": "Demande de match introuvable."}, 404)
                sender_pseudo = row["sender_pseudo"] or f"Profil #{row['sender_id']}"
                receiver_pseudo = row["receiver_pseudo"] or f"Profil #{row['receiver_id']}"
                c.execute("DELETE FROM match_requests WHERE id = ?", (item_id,))
                for target_pid, summary_txt in (
                    (row["sender_id"], f"Votre demande de match envers {receiver_pseudo} a été supprimée par l'administrateur."),
                    (row["receiver_id"], f"La demande de match reçue de {sender_pseudo} a été supprimée par l'administrateur."),
                ):
                    if target_pid:
                        c.execute("""
                            INSERT INTO admin_deletion_notices (profile_id, item_type, title, summary, reason, deleted_by_pseudo)
                            VALUES (?, 'match', ?, ?, ?, ?)
                        """, (
                            target_pid,
                            f"Demande de match supprimée ({sender_pseudo} → {receiver_pseudo})",
                            summary_txt,
                            reason or None,
                            admin_pseudo,
                        ))
                        notified_count += 1
                log_user_action(
                    c, cur_u.get("id"), admin_pseudo,
                    action_category="suppression",
                    action_type="SUPPRESSION_MATCH_EN_ATTENTE",
                    summary=f"Suppression demande de match #{item_id} ({sender_pseudo} → {receiver_pseudo})" + (f" — Motif : {reason}" if reason else ""),
                    target_id=str(item_id),
                    target_label=f"{sender_pseudo} → {receiver_pseudo}",
                    details={"item_type": "match", "item_id": item_id, "reason": reason},
                )

            elif item_type == "access_request":
                row = c.execute("""
                    SELECT ar.id, ar.profile_id, ar.target_type, ar.target_value, ar.action_type,
                           p.pseudo
                    FROM admin_access_requests ar
                    LEFT JOIN profiles p ON p.id = ar.profile_id
                    WHERE ar.id = ?
                """, (item_id,)).fetchone()
                if not row:
                    conn.close()
                    return self._send_json({"error": "Demande d'accès introuvable."}, 404)
                is_revoke = (row["action_type"] == "revoke")
                lbl_kind = "Demande de retrait d'accès" if is_revoke else "Demande d'accès"
                target_lbl = f"Catégorie {row['target_value']}" if row["target_type"] == "classe" else (row["target_value"] or "")
                pseudo = row["pseudo"] or f"Profil #{row['profile_id']}"
                c.execute("DELETE FROM admin_access_requests WHERE id = ?", (item_id,))
                if row["profile_id"]:
                    c.execute("""
                        INSERT INTO admin_deletion_notices (profile_id, item_type, title, summary, reason, deleted_by_pseudo)
                        VALUES (?, ?, ?, ?, ?, ?)
                    """, (
                        row["profile_id"],
                        "access_revoke" if is_revoke else "access_grant",
                        f"{lbl_kind} supprimée ({target_lbl})",
                        f"Votre {lbl_kind.lower()} pour « {target_lbl} » a été supprimée par l'administrateur.",
                        reason or None,
                        admin_pseudo,
                    ))
                    notified_count = 1
                log_user_action(
                    c, cur_u.get("id"), admin_pseudo,
                    action_category="suppression",
                    action_type="SUPPRESSION_DEMANDE_ACCES",
                    summary=f"Suppression {lbl_kind.lower()} #{item_id} de {pseudo} ({target_lbl})" + (f" — Motif : {reason}" if reason else ""),
                    target_id=str(item_id),
                    target_label=f"{pseudo} • {target_lbl}",
                    details={"item_type": "access_request", "item_id": item_id, "reason": reason},
                )

            elif item_type == "arbitrage_question":
                row = c.execute("SELECT id, texte FROM questions WHERE id = ? AND status = 'pending'", (item_id,)).fetchone()
                if not row:
                    conn.close()
                    return self._send_json({"error": "Question en arbitrage introuvable."}, 404)
                c.execute("DELETE FROM questions WHERE id = ? AND status = 'pending'", (item_id,))
                log_user_action(
                    c, cur_u.get("id"), admin_pseudo,
                    action_category="suppression",
                    action_type="SUPPRESSION_ARBITRAGE_QUESTION",
                    summary=f"Suppression proposition de question #{item_id}" + (f" — Motif : {reason}" if reason else ""),
                    target_id=str(item_id),
                    target_label=(row["texte"] or "")[:80],
                    details={"item_type": "arbitrage_question", "item_id": item_id, "reason": reason},
                )
            else:
                conn.close()
                return self._send_json({"error": f"Type de demande inconnu : {item_type}"}, 400)

            conn.commit()
            conn.close()
            return self._send_json({
                "ok": True,
                "notified_count": notified_count,
                "message": "Demande supprimée." + (" Les profils concernés ont été informés." if notified_count > 0 else "")
            })

        # Acquitter / masquer une notification de suppression admin pour un membre
        elif path.startswith("/api/admin-notices/") and path.endswith("/dismiss"):
            cur_u = self.get_current_user()
            try:
                nid = int(path.split("/")[3])
            except (ValueError, IndexError):
                conn.close()
                return self._send_json({"error": "Identifiant de notification invalide."}, 400)
            row = c.execute("SELECT id, profile_id FROM admin_deletion_notices WHERE id = ?", (nid,)).fetchone()
            if not row:
                conn.close()
                return self._send_json({"error": "Notification introuvable."}, 404)
            if cur_u and cur_u.get("role") != "admin" and int(cur_u.get("id") or 0) != int(row["profile_id"]):
                conn.close()
                return self._send_json({"error": "Action non autorisée."}, 403)
            c.execute("UPDATE admin_deletion_notices SET dismissed_at = CURRENT_TIMESTAMP WHERE id = ?", (nid,))
            conn.commit()
            conn.close()
            return self._send_json({"ok": True})

        # Enregistrement des paramètres de sécurité & session (Administrateur)
        elif path == "/api/admin/security-settings":
            cur_u = self.get_current_user()
            if not cur_u or cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Accès réservé aux administrateurs."}, 403)
            raw_val = data.get("inactivity_timeout_minutes")
            try:
                timeout_min = int(raw_val)
            except (TypeError, ValueError):
                conn.close()
                return self._send_json({"error": "La durée d'inactivité doit être un nombre entier (en minutes)."}, 400)
            if timeout_min < 0 or timeout_min > 1440:
                conn.close()
                return self._send_json({"error": "La durée d'inactivité doit être comprise entre 0 et 1440 minutes (24h)."}, 400)
            c.execute("""
                INSERT INTO app_settings (key, value, updated_at) VALUES ('inactivity_timeout_minutes', ?, CURRENT_TIMESTAMP)
                ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = CURRENT_TIMESTAMP
            """, (str(timeout_min),))
            log_user_action(
                c, cur_u.get("id"), cur_u.get("pseudo"),
                action_category="modification",
                action_type="CONFIG_SECURITE",
                summary=f"Délai d'inactivité en production réglé sur {timeout_min} min" if timeout_min > 0 else "Déconnexion automatique pour inactivité désactivée",
                target_label="Sécurité & Session",
                details={"inactivity_timeout_minutes": timeout_min},
            )
            conn.commit()
            is_prod_req = self._is_production_request()
            conn.close()
            return self._send_json({
                "ok": True,
                "inactivity_timeout_minutes": timeout_min,
                "inactivity_timeout_active": bool(is_prod_req and timeout_min > 0),
                "is_production": is_prod_req,
                "message": "Paramètre de sécurité enregistré."
            })

        # Annulation d'une suppression de question(s) depuis le journal d'audit
        elif path.startswith("/api/admin/user-actions-history/") and path.endswith("/undo-delete"):
            cur_u = self.get_current_user()
            if cur_u and cur_u.get("role") != "admin":
                conn.close()
                return self._send_json({"error": "Action réservée aux administrateurs."}, 403)
            try:
                ahid = int(path.split("/")[4])
            except (ValueError, IndexError):
                conn.close()
                return self._send_json({"error": "Identifiant d'historique invalide."}, 400)

            c.execute("SELECT * FROM user_actions_history WHERE id = ?", (ahid,))
            h_row = c.fetchone()
            if not h_row:
                conn.close()
                return self._send_json({"error": "Entrée d'historique introuvable."}, 404)
            if h_row["action_type"] != "QUESTION_BANK_DELETE":
                conn.close()
                return self._send_json({"error": "Seules les suppressions de la banque de questions peuvent être annulées ici."}, 400)

            try:
                details = json.loads(h_row["details_json"]) if h_row["details_json"] else {}
            except Exception:
                details = {}

            if details.get("restored"):
                conn.close()
                return self._send_json({"error": "Cette suppression a déjà été annulée."}, 400)

            deleted_questions = details.get("deleted_questions") or []
            if not deleted_questions:
                conn.close()
                return self._send_json({"error": "Aucun instantané de question disponible pour cette suppression."}, 400)

            q_restored = restore_snapshot_rows(c, "questions", deleted_questions)
            a_restored = restore_snapshot_rows(c, "answers", details.get("deleted_answers") or [])
            s_restored = restore_snapshot_rows(c, "identity_answers_self", details.get("deleted_identity_self") or [])
            p_restored = restore_snapshot_rows(c, "identity_answers_partner", details.get("deleted_identity_partner") or [])

            reattached_cnt = 0
            parent_qid = details.get("deleted_question_id") or h_row["target_id"]
            if parent_qid and details.get("attached_mode") != "delete_all":
                for cid in (details.get("promoted_child_ids") or []):
                    c.execute(
                        "UPDATE questions SET n_quest_lie = ? WHERE id = ? AND (n_quest_lie IS NULL OR n_quest_lie = 0)",
                        (int(parent_qid), int(cid))
                    )
                    reattached_cnt += c.rowcount
                for mid in (details.get("mirror_cleared_ids") or []):
                    c.execute(
                        "UPDATE questions SET n_quest_lie = ? WHERE id = ? AND (n_quest_lie IS NULL OR n_quest_lie = 0)",
                        (int(parent_qid), int(mid))
                    )

            actor_id, actor_pseudo = resolve_audit_actor(self, c)
            now_utc_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            details["restored"] = True
            details["restored_at"] = now_utc_iso
            details["restored_by"] = actor_pseudo
            c.execute(
                "UPDATE user_actions_history SET details_json = ? WHERE id = ?",
                (json.dumps(details, ensure_ascii=False), ahid)
            )

            log_user_action(
                c, actor_id, actor_pseudo,
                action_category="modification",
                action_type="QUESTION_BANK_RESTORE",
                summary=f"Annulation suppression #{ahid} : {q_restored} question(s) et {a_restored} réponse(s) restaurée(s)" + (f", {reattached_cnt} rattachement(s) rétabli(s)" if reattached_cnt else ""),
                target_id=h_row["target_id"],
                target_label=h_row["target_label"] or f"Question #{parent_qid}",
                details={
                    "source_history_id": ahid,
                    "restored_questions_count": q_restored,
                    "restored_answers_count": a_restored,
                    "restored_self_count": s_restored,
                    "restored_partner_count": p_restored,
                    "reattached_children_count": reattached_cnt,
                    "restored_question_ids": [q.get("id") for q in deleted_questions],
                },
                nature="Modification",
            )
            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "source_history_id": ahid,
                "restored_questions": q_restored,
                "restored_answers": a_restored,
                "reattached_children": reattached_cnt,
                "message": f"Restauration réussie : {q_restored} question(s) et {a_restored} réponse(s) remises en base."
            })

        conn.close()
        return self._send_json({"error": "Endpoint non trouvé"}, 404)

    def _recognize_voice_wav(self, audio_b64, choices_list=None):
        """Reconnaît la parole française dans un flux WAV PCM via System.Speech (Windows fr-FR)."""
        if not audio_b64:
            return {"ok": False, "error": "Audio vide"}
        try:
            raw_wav = base64.b64decode(audio_b64)
        except Exception:
            return {"ok": False, "error": "Encodage audio invalide"}

        tmp_fd, tmp_path = tempfile.mkstemp(suffix=".wav", prefix="affinity_voice_")
        try:
            with os.fdopen(tmp_fd, "wb") as f:
                f.write(raw_wav)

            return recognize_wav_with_windows_worker(tmp_path, choices_list or [])
        finally:
            try:
                if os.path.exists(tmp_path):
                    os.remove(tmp_path)
            except Exception:
                pass

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/profiles/") and path.endswith("/self-delete"):
            cur_u = self.get_current_user()
            try:
                pid = int(path.split("/")[3])
            except (ValueError, IndexError):
                return self._send_json({"error": "Identifiant de profil invalide."}, 400)
            if not cur_u or int(cur_u.get("id") or 0) != pid:
                return self._send_json({"error": "Vous ne pouvez supprimer que votre propre compte."}, 403)
            if cur_u.get("role") == "admin":
                return self._send_json({"error": "Un compte administrateur ne peut pas s'auto-supprimer depuis l'interface."}, 403)
            conn = get_db()
            c = conn.cursor()
            for tbl in (
                "answer_notes", "answers", "identity_answers_self", "identity_answers_partner",
                "identity_cards", "profile_question_access", "admin_access_requests",
                "admin_deletion_notices", "sessions", "connection_history",
            ):
                try:
                    c.execute(f"DELETE FROM {tbl} WHERE profile_id = ?", (pid,))
                except Exception:
                    pass
            try:
                c.execute("DELETE FROM match_requests WHERE sender_id = ? OR receiver_id = ?", (pid, pid))
            except Exception:
                pass
            c.execute("DELETE FROM profiles WHERE id = ?", (pid,))
            log_user_action(
                c, None, "RGPD",
                action_category="suppression",
                action_type="SUPPRESSION_COMPTE_RGPD",
                summary=f"Suppression volontaire du compte #{pid} par son titulaire (droit à l'effacement RGPD)",
                target_id=str(pid),
                target_label=f"Compte #{pid}",
            )
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "deleted_id": pid})
        elif path.startswith("/api/profiles/"):
            pid = int(path.split("/")[3])
            conn = get_db()
            c = conn.cursor()
            c.execute("DELETE FROM profiles WHERE id = ?", (pid,))
            c.execute("DELETE FROM identity_cards WHERE profile_id = ?", (pid,))
            c.execute("DELETE FROM answers WHERE profile_id = ?", (pid,))
            c.execute("DELETE FROM identity_answers_self WHERE profile_id = ?", (pid,))
            c.execute("DELETE FROM identity_answers_partner WHERE profile_id = ?", (pid,))
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "deleted_id": pid})
        elif path.startswith("/api/questions/"):
            qid = int(path.split("/")[3])
            query_params = urllib.parse.parse_qs(parsed.query)
            attached_mode = (query_params.get("attached_mode", ["detach_promote"])[0] or "detach_promote").strip().lower()
            conn = get_db()
            c = conn.cursor()
            c.execute("SELECT id, classe FROM questions WHERE id = ?", (qid,))
            q_row = c.fetchone()
            if not q_row:
                conn.close()
                return self._send_json({"error": "Question introuvable."}, 404)

            c.execute(
                "SELECT id FROM questions WHERE n_quest_lie = ? AND id != ? AND classe != 8",
                (qid, qid)
            )
            child_ids = [r["id"] for r in c.fetchall()]
            c.execute(
                "SELECT id FROM questions WHERE n_quest_lie = ? AND id != ? AND classe = 8",
                (qid, qid)
            )
            mirror_cleared_ids = [r["id"] for r in c.fetchall()]

            ids_for_snapshot = ([qid] + child_ids) if (attached_mode == "delete_all" and child_ids) else [qid]
            bundle = snapshot_questions_bundle(c, ids_for_snapshot)

            promoted_count = 0
            if attached_mode == "delete_all" and child_ids:
                ids_to_delete = [qid] + child_ids
                placeholders = ",".join("?" for _ in ids_to_delete)
                c.execute(f"DELETE FROM questions WHERE id IN ({placeholders})", tuple(ids_to_delete))
                c.execute(f"DELETE FROM answers WHERE question_id IN ({placeholders})", tuple(ids_to_delete))
                c.execute(f"DELETE FROM identity_answers_self WHERE question_id IN ({placeholders})", tuple(ids_to_delete))
                c.execute(f"DELETE FROM identity_answers_partner WHERE question_id IN ({placeholders})", tuple(ids_to_delete))
                deleted_count = len(ids_to_delete)
            else:
                if child_ids:
                    placeholders = ",".join("?" for _ in child_ids)
                    c.execute(f"UPDATE questions SET n_quest_lie = 0 WHERE id IN ({placeholders})", tuple(child_ids))
                    promoted_count = c.rowcount
                # Nettoie aussi un éventuel lien miroir (ex: classe 8) sans promouvoir d'autres questions
                c.execute("UPDATE questions SET n_quest_lie = 0 WHERE n_quest_lie = ?", (qid,))
                c.execute("DELETE FROM questions WHERE id = ?", (qid,))
                c.execute("DELETE FROM answers WHERE question_id = ?", (qid,))
                c.execute("DELETE FROM identity_answers_self WHERE question_id = ?", (qid,))
                c.execute("DELETE FROM identity_answers_partner WHERE question_id = ?", (qid,))
                deleted_count = 1

            q_main = next((q for q in bundle["questions"] if q["id"] == qid), {})
            main_texte = q_main.get("texte") or f"Question #{qid}"
            q_type = q_main.get("type") or "?"
            ans_cnt = len(bundle["answers"]) + len(bundle["identity_answers_self"]) + len(bundle["identity_answers_partner"])
            summ = f"Suppression question #{qid} (Type {q_type}) : {main_texte[:110]}"
            if attached_mode == "delete_all" and child_ids:
                summ += f" (+ {len(child_ids)} attachée(s) supprimée(s))"
            elif promoted_count > 0:
                summ += f" ({promoted_count} attachée(s) détachée(s))"
            if ans_cnt > 0:
                summ += f" — {ans_cnt} réponse(s) sauvegardée(s)"

            actor_id, actor_pseudo = resolve_audit_actor(self, c)
            log_user_action(
                c, actor_id, actor_pseudo,
                action_category="modification",
                action_type="QUESTION_BANK_DELETE",
                summary=summ,
                target_id=qid,
                target_label=main_texte,
                details={
                    "deleted_question_id": qid,
                    "attached_mode": attached_mode,
                    "deleted_questions": bundle["questions"],
                    "deleted_answers": bundle["answers"],
                    "deleted_identity_self": bundle["identity_answers_self"],
                    "deleted_identity_partner": bundle["identity_answers_partner"],
                    "promoted_child_ids": child_ids if attached_mode != "delete_all" else [],
                    "mirror_cleared_ids": mirror_cleared_ids if attached_mode != "delete_all" else [],
                    "restored": False,
                    "restored_at": None,
                    "restored_by": None,
                },
                nature="Modification",
            )

            conn.commit()
            conn.close()
            return self._send_json({
                "success": True,
                "deleted_id": qid,
                "deleted_count": deleted_count,
                "promoted_count": promoted_count,
                "attached_mode": attached_mode
            })
        elif path.startswith("/api/admin/ai-suggested-questions/"):
            user = self.get_current_user()
            if user and user.get("role") != "admin":
                return self._send_json({"error": "Action réservée à l'administrateur."}, 403)
            sid = int(path.split("/")[4])
            conn = get_db()
            c = conn.cursor()
            c.execute("DELETE FROM ai_suggested_questions WHERE id = ?", (sid,))
            deleted = c.rowcount
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "deleted_id": sid, "deleted": deleted})
        elif path.startswith("/api/admin/match-history/"):
            hid = int(path.split("/")[4])
            conn = get_db()
            c = conn.cursor()
            c.execute("DELETE FROM admin_match_history WHERE id = ?", (hid,))
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "deleted_id": hid, "message": "Calcul supprimé de l'historique."})
        elif path.startswith("/api/admin/subscriber-match-requests/"):
            mrid = int(path.split("/")[4])
            conn = get_db()
            c = conn.cursor()
            c.execute("DELETE FROM match_requests WHERE id = ?", (mrid,))
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "deleted_id": mrid, "message": "Demande de match supprimée."})
        elif path.startswith("/api/admin/user-actions-history/"):
            user = self.get_current_user()
            if user and user.get("role") != "admin":
                return self._send_json({"error": "Action réservée à l'administrateur."}, 403)
            ahid = int(path.split("/")[4])
            conn = get_db()
            c = conn.cursor()
            c.execute("DELETE FROM user_actions_history WHERE id = ?", (ahid,))
            deleted = c.rowcount
            conn.commit()
            conn.close()
            return self._send_json({"success": True, "deleted_id": ahid, "deleted_count": deleted, "message": "Entrée de l'historique supprimée avec succès."})
        return self._send_json({"error": "Non supporté"}, 404)

def backup_local_db():
    """
    Crée une copie de sauvegarde horodatée de la base de données dans le dossier backups/
    Conserve les 15 sauvegardes les plus récentes pour préserver durablement les profils,
    les questions et les réponses saisies en local.
    """
    if not os.path.exists(DB_PATH):
        return None
    try:
        backup_dir = os.path.join(BASE_DIR, "backups")
        os.makedirs(backup_dir, exist_ok=True)
        now_str = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_file = os.path.join(backup_dir, f"affinity_backup_{now_str}.db")
        shutil.copy2(DB_PATH, backup_file)

        # Rotation : conserver les 15 sauvegardes les plus récentes
        backups = sorted([
            os.path.join(backup_dir, f) for f in os.listdir(backup_dir)
            if f.startswith("affinity_backup_") and f.endswith(".db")
        ])
        if len(backups) > 15:
            for old_b in backups[:-15]:
                try:
                    os.remove(old_b)
                except Exception:
                    pass
        print(f"[BACKUP] Sauvegarde locale sécurisée : {os.path.basename(backup_file)}")
        return backup_file
    except Exception as err:
        print(f"[BACKUP] Erreur sauvegarde automatique : {err}")
        return None

_VOICE_WORKER_LOCK = threading.Lock()
_VOICE_WORKER_PROC = None

_VOICE_PS_SCRIPT = r'''
Add-Type -AssemblyName System.Speech
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$culture = New-Object System.Globalization.CultureInfo("fr-FR")

while ($true) {
    $line = [Console]::In.ReadLine()
    if ($null -eq $line) { break }
    if ([string]::IsNullOrWhiteSpace($line)) { continue }
    try {
        $req = $line | ConvertFrom-Json
        $wavPath = $req.wav
        $choicesArr = @()
        if ($req.choices) {
            foreach ($c in $req.choices) {
                $s = [string]$c
                if (-not [string]::IsNullOrWhiteSpace($s)) { $choicesArr += $s.Trim() }
            }
        }
        if ($choicesArr.Count -eq 0) {
            $choicesArr = @("oui", "non", "un", "deux", "trois", "quatre", "cinq", "six")
        }

        $rec = New-Object System.Speech.Recognition.SpeechRecognitionEngine($culture)
        $rec.InitialSilenceTimeout = [TimeSpan]::FromSeconds(0)
        $rec.BabbleTimeout = [TimeSpan]::FromSeconds(0)
        $rec.EndSilenceTimeout = [TimeSpan]::FromMilliseconds(350)
        $rec.EndSilenceTimeoutAmbiguous = [TimeSpan]::FromMilliseconds(450)
        $rec.MaxAlternates = 4

        $choices = New-Object System.Speech.Recognition.Choices($choicesArr)
        $gb = New-Object System.Speech.Recognition.GrammarBuilder($choices)
        $gb.Culture = $culture
        $grammar = New-Object System.Speech.Recognition.Grammar($gb)
        $rec.LoadGrammar($grammar)
        $rec.SetInputToWaveFile($wavPath)
        $result = $rec.Recognize()
        $rec.Dispose()

        if ($result -and $result.Confidence -ge 0.14) {
            $alts = @()
            foreach ($alt in $result.Alternates) {
                if ($alt.Text -and ($alts -notcontains $alt.Text)) {
                    $alts += $alt.Text
                }
            }
            if ($alts.Count -eq 0) { $alts = @($result.Text) }
            $out = @{ ok = $true; text = $result.Text; alternatives = $alts; confidence = [Math]::Round($result.Confidence, 3); source = "grammar" } | ConvertTo-Json -Compress
            [Console]::Out.WriteLine($out)
        } else {
            # Deuxième passe libre (DictationGrammar) si l'utilisateur a prononcé une phrase libre
            $recFree = New-Object System.Speech.Recognition.SpeechRecognitionEngine($culture)
            $recFree.MaxAlternates = 3
            $dictGrammar = New-Object System.Speech.Recognition.DictationGrammar
            $recFree.LoadGrammar($dictGrammar)
            $recFree.SetInputToWaveFile($wavPath)
            $resFree = $recFree.Recognize()
            $recFree.Dispose()

            if ($resFree -and -not [string]::IsNullOrWhiteSpace($resFree.Text)) {
                $altsFree = @()
                foreach ($alt in $resFree.Alternates) {
                    if ($alt.Text -and ($altsFree -notcontains $alt.Text)) {
                        $altsFree += $alt.Text
                    }
                }
                if ($altsFree.Count -eq 0) { $altsFree = @($resFree.Text) }
                $out = @{ ok = $true; text = $resFree.Text; alternatives = $altsFree; confidence = [Math]::Round($resFree.Confidence, 3); source = "dictation" } | ConvertTo-Json -Compress
                [Console]::Out.WriteLine($out)
            } else {
                $out = @{ ok = $true; text = ""; alternatives = @(); confidence = 0; source = "none" } | ConvertTo-Json -Compress
                [Console]::Out.WriteLine($out)
            }
        }
        [Console]::Out.Flush()
    } catch {
        $errObj = @{ ok = $false; text = ""; alternatives = @(); error = $_.Exception.Message } | ConvertTo-Json -Compress
        [Console]::Out.WriteLine($errObj)
        [Console]::Out.Flush()
    }
}
'''

def _ensure_voice_worker():
    global _VOICE_WORKER_PROC
    if _VOICE_WORKER_PROC is not None and _VOICE_WORKER_PROC.poll() is None:
        return _VOICE_WORKER_PROC
    creation_flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    encoded_cmd = base64.b64encode(_VOICE_PS_SCRIPT.encode("utf-16le")).decode("ascii")
    _VOICE_WORKER_PROC = subprocess.Popen(
        ["powershell", "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded_cmd],
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        bufsize=1,
        creationflags=creation_flags
    )
    return _VOICE_WORKER_PROC

def recognize_wav_with_windows_worker(wav_path, choices_list):
    with _VOICE_WORKER_LOCK:
        for attempt in range(2):
            try:
                proc = _ensure_voice_worker()
                payload = json.dumps({"wav": wav_path, "choices": choices_list}, ensure_ascii=False)
                proc.stdin.write(payload + "\n")
                proc.stdin.flush()
                line = proc.stdout.readline()
                if not line:
                    raise RuntimeError("Worker vocal fermé")
                return json.loads(line.strip())
            except Exception as err:
                global _VOICE_WORKER_PROC
                try:
                    if _VOICE_WORKER_PROC:
                        _VOICE_WORKER_PROC.kill()
                except Exception:
                    pass
                _VOICE_WORKER_PROC = None
                if attempt == 1:
                    return {"ok": False, "text": "", "error": str(err)}
    return {"ok": False, "text": "", "error": "Échec reconnaissance vocale"}

class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True

def run():
    init_db()
    backup_local_db()
    print(f"=== AFFINITY SERVEUR PRÊT ===")
    print(f"Écoute sur http://localhost:{PORT}")
    server = ThreadedTCPServer(("", PORT), AffinityHandler)
    server.serve_forever()

if __name__ == "__main__":
    run()
