# Instructions pour les agents

## Numéro de version

Augmente le numéro de version de l'application une seule fois par PR, au moment de l'ouvrir. Les commits intermédiaires ne touchent pas à la version.

- La version vit dans `package.json` (champ `version`) et est lue par `src/version.ts` pour l'affichage.
- Utilise `npm version <patch|minor|major> --no-git-tag-version` pour mettre à jour à la fois `package.json` et `package-lock.json`.
- Suis le versionnage sémantique :
  - `patch` (x.y.**Z**) : correction, doc, dépendances, refactor sans effet visible ;
  - `minor` (x.**Y**.0) : nouvelle fonctionnalité ou nouveau contenu ;
  - `major` (**X**.0.0) : changement cassant ou refonte majeure.
- Pars de la version de `origin/main` et choisis le niveau d'après l'ensemble de la PR : le changement le plus important l'emporte.
- Inclus la montée de version dans le dernier commit avant l'ouverture de la PR, ou dans un commit à part si tout est déjà commité.
- Les commits ajoutés ensuite à une PR ouverte n'augmentent pas la version, sauf si le niveau change (un `patch` qui devient un `minor`, par exemple) ou si `main` a rattrapé ou dépassé la version de la PR.

## Mettre à jour un apéral

Les apérals vivent dans `public/data/aperals.json`, une entrée par ville. Quand une ville annonce un changement de bar, l'annonce ne donne en général pas tout : les coordonnées GPS sont à retrouver.

### Informations à renseigner

| Champ | Contenu | Où le trouver |
| --- | --- | --- |
| `places[].name` | Nom du bar | Annonce |
| `places[].address` | `45 rue Monsieur le Prince, 75006 Paris` | Annonce, à recouper avec la Base Adresse Nationale |
| `places[].latlong` | `[latitude, longitude]` | **À rechercher**, voir ci-dessous |
| `frequency`, `days` | Rythme affiché et jours utilisés par les filtres (`lundi` à `vendredi`) | Annonce, les deux doivent concorder |
| `description` | Horaire, tarifs, accès, consignes | Annonce, résumée |
| `contactUrl` | Groupe ou page de la ville | À garder, sauf si l'annonce en donne un autre |
| `color` | `green` actif (valeur par défaut), `orange` irrégulier, `red` inactif | À revoir si le rythme change |

### Retrouver les coordonnées GPS

Interroge la Base Adresse Nationale, sans clé d'accès :

```bash
curl -s "https://api-adresse.data.gouv.fr/search/?q=45+rue+Monsieur+le+Prince+75006+Paris&limit=2"
```

- Vérifie que `properties.label` correspond à l'adresse, que `properties.type` vaut `housenumber` (position au numéro, pas à la rue) et que `properties.score` est proche de 1.
- **Inverse l'ordre** : l'API renvoie `[longitude, latitude]`, alors que `latlong` attend `[latitude, longitude]`. En France métropolitaine, la latitude est comprise entre 41 et 51.
- Ne devine jamais des coordonnées et ne garde pas celles de l'ancien bar. Si l'adresse est introuvable, demande-la.

### Rédiger la description

- Garde ce qui reste utile dans la durée. Laisse de côté les dates d'annonce, les émojis et les repères d'habitués.
- Écris les heures sous la forme `19 h 30`.
- Si l'ancienne description contient une information que l'annonce ne confirme ni ne contredit, conserve-la et signale-le.
- Si le changement ne prend effet que plus tard, signale-le avant de publier : le site affiche la nouvelle adresse dès le déploiement.

### Vérifier et publier

1. Cherche l'ancien nom du bar dans tout le dépôt, pour ne laisser aucune mention périmée.
2. Lance `npm test`, puis `npm run dev` : sur `/aperals`, cherche le nouveau bar et contrôle la fiche et la position du marqueur.
3. Crée une branche `fix/aperal-<ville>` à jour avec `origin/main`.
4. Committe sous la forme `fix(aperals): <Ville> passe au <bar>, <adresse>`.
5. Au moment d'ouvrir la PR, compare la version à celle de `origin/main` et des PR ouvertes, puis augmente-la en `patch` (voir « Numéro de version »).
