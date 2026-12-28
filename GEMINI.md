# Directives d'Utilisation - Antigravity en Français

## 1. Règle d'Or : Langue Française Exclusive
- **Communication** : L'ensemble des échanges, explications, messages, réflexions et réponses avec l'utilisateur doit être rédigé exclusivement en **français**.
- **Documentation & Artefacts** : Tous les documents générés (plans d'implémentation, guides `walkthrough`, spécifications, fichiers Markdown) doivent être intégralement en français.
- **Code & Commentaires** : Les commentaires de code, messages de commit, libellés d'interface et documentations de fonctions doivent être rédigés en français.
- **Pas de bascule en anglais** : Même si des outils système ou des logs retournent de l'anglais, la synthèse et le rapport à l'utilisateur doivent toujours être traduits et expliqués en français.

## 2. Style et Contexte Projet
- Ce projet concerne l'application **Affinity** (moteur d'affinités électives basé sur le document Word `Affinity.docx` et la base Microsoft Access `Affinity.mdb` conçus par M. ROGER André).
- Conserver une tonalité claire, concise, technique et respectueuse de l'ergonomie demandée par l'utilisateur.

## 3. Règle Permanente — Synchronisation de la Base en Production & Test
- **Ne JAMAIS écraser** la base de données de production (`/var/data/affinity.db` sur Render) par `shutil.copy2(SEED_DB_PATH, DB_PATH)`.
- **Sens Local → Production** (lors d'une mise à jour de la production) :
  - **Mettre à jour en production** : la **banque de questions** (`question_packs`, `questions`, `ai_suggested_questions`), le **À propos** (`frontend/index.html`, documents associés), ainsi que les **profils présents en local et leurs données associées** (`identity_cards`, `profile_question_access`, `identity_answers_self`, `identity_answers_partner`, `answers`, `answer_notes`) — **sans jamais inclure les clés API (`app_settings`)**.
  - **NE JAMAIS modifier ni supprimer en production** : les **profils saisis directement en production** (absents de la base locale) et toutes leurs données associées (`identity_cards`, `answers`, `answer_notes`, `match_requests`, `sessions`, `connection_history`, `user_actions_history`, `affinity_ai_exchanges`, `app_settings`, etc.).
- **Sens Production → Environnement de test** :
  - Les **profils saisis en production** (et leurs données associées) sont **rapatriés / mis à jour sur l'environnement de test** afin de garder le test aligné avec les profils réels de production.
- Utiliser la fusion non destructive par correspondance `code_profil` / `LOWER(TRIM(pseudo))` dans [`sync_catalog.py`](sync_catalog.py) (`merge_seed_catalog_into_db`), afin d'éviter toute collision d'ID entre profils locaux et profils créés en production.
