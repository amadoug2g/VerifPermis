# 100 Vérifs

Révise les questions de vérification pour assurer le jour J.

**[S’entraîner sur 100verifs.pages.dev](https://100verifs.pages.dev)**

<img src="ios/Captures/accueil.webp" width="280" alt="Accueil de l’application iPhone avec une progression d’exemple : jauge « Prêt à 65 % », compteur arrêté sur 048501 et bouton « Lancer le compteur ».">

## Pour qui

Pour les candidats au permis B (voiture) qui veulent préparer les questions posées pendant l’examen pratique.

## Le jour de l’examen

L’examinateur lit les deux derniers chiffres du compteur kilométrique. Ce numéro, de 00 à 99, désigne trois questions à l’oral : une vérification à l’intérieur ou à l’extérieur de la voiture, une question de sécurité routière et une question de premiers secours. Cette épreuve est en vigueur sous cette forme depuis le 1er janvier 2018.

## Ce qui existe aujourd’hui

- **Sur le web** : l’entraînement est en ligne. La réponse s’écrit, une IA la corrige et la réponse officielle s’affiche.
- **Sur iPhone** : l’application est en préparation pour TestFlight. Elle n’est pas sur l’App Store.

## Les limites

- La correction par l’IA peut se tromper. La réponse officielle fait foi.
- Le nombre de corrections par l’IA est limité chaque jour.
- Seul le permis voiture est couvert.
- C’est un projet indépendant, sans aucun lien avec l’État.

## D’où viennent les questions

De la banque des vérifications du permis B publiée par la Délégation à la sécurité routière, édition de janvier 2018.

## Pour les développeurs

### Technique

- Site : Vite et JavaScript sans framework.
- Hébergement et correction : Cloudflare Pages et Workers AI.
- Application iPhone : SwiftUI.

### Dossiers

| Dossier | Contenu |
|---|---|
| `src/`, `index.html` | L’entraînement sur le web |
| `server/`, `pages/`, `workers/`, `worker.js` | La correction par l’IA, sa limite par visiteur et la configuration Cloudflare |
| `landing/` | Les sources de la page d’accueil, construite dans `public/trois-points/` |
| `content/`, `scenes/` | Les questions et les dessins de l’application iPhone |
| `ios/` | L’application iPhone ([mode d’emploi](ios/README.md)) |
| `scripts/`, `tests/` | La construction des sites et les tests |

### Commandes

Avec Node 20 ou plus récent :

```bash
npm install
npm run dev            # entraînement sur http://localhost:3000, sans la correction par l’IA
npm test               # tests Vitest
npm run build          # entraînement seul, dans dist/
npm run build:site     # site complet, dans dist-pages/
npm run build:landing  # page d’accueil, dans public/trois-points/
```

`build:landing` et les tests à l’écran de la page d’accueil (`node landing/test.mjs`, après `build:landing`) demandent en plus Playwright et son navigateur Chromium, absents de `package.json`.

### Tests et publication

`npm test` vérifie entre autres les scénarios du site par rapport au texte de la banque officielle. GitHub lance ces tests sur `main`, sur les branches `feat/**` et `fix/**`, et sur les demandes de fusion vers `main`. L’application iPhone a ses propres tests (`.github/workflows/ios.yml`).

**Un push sur `main` publie.** Le site part sur Cloudflare après les tests et la construction (`.github/workflows/ci.yml`). Le dossier `docs/` part sur GitHub Pages.

## Licence

Code sous licence MIT. Les questions et les réponses officielles appartiennent à leur source.
