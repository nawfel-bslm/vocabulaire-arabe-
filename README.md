# Vocabulaire Al Isbaah

Application de révision du vocabulaire arabe (niveau 1) : fiches, flashcards, quiz et parcours, et un onglet Coran (flashcards des 200 mots les plus utilisés, en 10 niveaux de 20).

- `index.html` : toute l'application (contenu des leçons, style et code).
- `sw.js` : fonctionnement hors connexion. Changer le numéro de `CACHE` si une police ou une icône change.
- `manifest.webmanifest`, `icon-*.png` : installation sur l'écran d'accueil.
- `fonts/` : polices Nunito et Amiri (licence SIL OFL).

Révisions programmées : chaque flashcard a sa prochaine date (répétition espacée, d'après [autonomous-learning-os](https://github.com/gquthier/autonomous-learning-os), licence MIT, © 2026 Gauthier Thiry).

La progression est gardée sur l'appareil. En option, elle se synchronise entre appareils par un gist non répertorié du compte GitHub de la personne (jeton personnel limité aux gists, gardé sur l'appareil). Ne jamais mettre ce jeton ni la progression dans ce dépôt.

Onglet Coran : texte de [Tanzil](https://tanzil.net) (Uthmani 1.1, © 2007-2024 Tanzil Project, CC BY 3.0, copie exacte obligatoire), traduction de Muhammad Hamidullah diffusée par Tanzil, fréquence des mots d'après le [Quranic Arabic Corpus](https://corpus.quran.com). Ne jamais écrire un verset à la main : le copier de la source, puis ajouter son empreinte dans le contrôle.

Contrôle automatique : à chaque modification proposée, GitHub ouvre l'app et vérifie les pluriels, les formes des verbes, les voyelles et les phrases (`.github/controle/controle.cjs`). Un mot sans pluriel usuel s'ajoute à la liste `SANS_PLURIEL` de ce fichier.
