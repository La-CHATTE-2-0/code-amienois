# Instructions pour les agents

## Numéro de version

À chaque nouveau commit, augmente le numéro de version de l'application.

- La version vit dans `package.json` (champ `version`) et est lue par `src/version.ts` pour l'affichage.
- Utilise `npm version <patch|minor|major> --no-git-tag-version` pour mettre à jour à la fois `package.json` et `package-lock.json`.
- Suis le versionnage sémantique :
  - `patch` (x.y.**Z**) : correction, doc, dépendances, refactor sans effet visible ;
  - `minor` (x.**Y**.0) : nouvelle fonctionnalité ou nouveau contenu ;
  - `major` (**X**.0.0) : changement cassant ou refonte majeure.
- Inclus la montée de version dans le même commit que le changement.
- Sur une branche qui compte plusieurs commits, chaque commit augmente la version par rapport au précédent.
