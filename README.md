# Vocabulaire Al Isbaah

Application de révision du vocabulaire arabe (niveau 1) : fiches, flashcards, quiz et parcours.

- `index.html` : toute l'application (contenu des leçons, style et code).
- `sw.js` : fonctionnement hors connexion. Changer le numéro de `CACHE` si une police ou une icône change.
- `manifest.webmanifest`, `icon-*.png` : installation sur l'écran d'accueil.
- `fonts/` : polices Nunito et Amiri (licence SIL OFL).

Révisions programmées : chaque flashcard a sa prochaine date (répétition espacée, d'après [autonomous-learning-os](https://github.com/gquthier/autonomous-learning-os), licence MIT, © 2026 Gauthier Thiry).

La progression est gardée sur l'appareil. « Transférer ma progression » permet de la passer d'un appareil à l'autre.

Contrôle automatique : à chaque modification proposée, GitHub ouvre l'app et vérifie les pluriels, les formes des verbes, les voyelles et les phrases (`.github/controle/controle.cjs`). Un mot sans pluriel usuel s'ajoute à la liste `SANS_PLURIEL` de ce fichier.
