# Directives d'Utilisation - Antigravity en Français

## 1. Règle d'Or : Langue Française Exclusive
- **Communication** : L'ensemble des échanges, explications, messages, réflexions et réponses avec l'utilisateur doit être rédigé exclusivement en **français**.
- **Documentation & Artefacts** : Tous les documents générés (plans d'implémentation, guides `walkthrough`, spécifications, fichiers Markdown) doivent être intégralement en français.
- **Code & Commentaires** : Les commentaires de code, messages de commit, libellés d'interface et documentations de fonctions doivent être rédigés en français.
- **Pas de bascule en anglais** : Même si des outils système ou des logs retournent de l'anglais, la synthèse et le rapport à l'utilisateur doivent toujours être traduits et expliqués en français.

## 2. Style et Contexte Projet
- Ce projet concerne l'application **Affinity** (moteur d'affinités électives basé sur le document Word `Affinity.docx` et la base Microsoft Access `Affinity.mdb` conçus par M. ROGER André).
- Conserver une tonalité claire, concise, technique et respectueuse de l'ergonomie demandée par l'utilisateur.

## 3. Règle Permanente — Synchronisation de la Base en Production
- **Ne JAMAIS écraser** la base de données de production (`/var/data/affinity.db` sur Render) par `shutil.copy2(SEED_DB_PATH, DB_PATH)`.
- Les **profils créés en production** et **toutes leurs données associées** (fiches d'identité, réponses, notes, matchs, historiques, sessions, clés API, réglages) doivent **toujours être préservés intégralement**.
- Pour toute future mise à jour du catalogue en production, utiliser exclusivement la fusion non destructive de [`sync_catalog.py`](sync_catalog.py) (`merge_seed_catalog_into_db`), qui ne met à jour que `question_packs`, `questions`, `ai_suggested_questions` et n'ajoute que les nouveaux profils IA (`is_ai = 1`) absents de la production.
