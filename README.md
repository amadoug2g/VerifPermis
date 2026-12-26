# 100 Vérifs

Révise les questions de vérification pour assurer le jour J.

**[Jouer un scénario sur 100verifs.pages.dev](https://100verifs.pages.dev/#points)**

<img src="ios/Captures/accueil.webp" width="280" alt="Accueil de l’application iPhone avec une progression d’exemple : jauge « Prêt à 65 % », compteur arrêté sur 048501 et bouton « Lancer le compteur ».">

## Pour qui

Pour les candidats au permis B (voiture) qui veulent préparer les questions posées pendant l’examen pratique.

## Le jour de l’examen

L’examinateur lit les deux derniers chiffres du compteur kilométrique. Ce numéro, de 00 à 99, désigne trois questions à l’oral : une vérification à l’intérieur ou à l’extérieur de la voiture, une question de sécurité routière et une question de premiers secours. Cette épreuve est en vigueur sous cette forme depuis le 1er janvier 2018.

## Ce qui existe aujourd’hui

- **Sur le web** : la page d’accueil permet de jouer des scénarios en entier, sans compte et sans rien enregistrer. Il n’y a pas de correction par une IA en ligne. Un formulaire permet de demander un e-mail à la sortie de l’application.
- **Sur iPhone** : l’application, avec les 100 scénarios et les révisions, est en préparation pour TestFlight. Elle n’est pas sur l’App Store.

## Les limites

- Sur le web, seuls les scénarios avec un geste sur un dessin, deux questions de mémoire et aucune note se jouent : pas les 100.
- Seul le permis voiture est couvert.
- C’est un projet indépendant, sans aucun lien avec l’État.

## D’où viennent les questions

De la banque des vérifications du permis B publiée par la Délégation à la sécurité routière, édition de janvier 2018.

## Pour les développeurs

### Technique

- Site : HTML, CSS et JavaScript sans framework, pages statiques sur Cloudflare Pages, avec une seule fonction (`pages/functions/api/tell.js`) pour le formulaire. Elle envoie un e-mail par Resend ; ses secrets `RESEND_KEY`, `MAIL_TO` et `MAIL_FROM` (facultatif) se règlent dans le projet Pages.
- Application iPhone : SwiftUI.
- Dans le dépôt, non publié : l’ancien entraînement web (Vite) et sa correction par l’IA (Cloudflare Workers AI).

### Dossiers

| Dossier | Contenu |
|---|---|
| `landing/` | La page d’accueil, construite dans `public/trois-points/` |
| `content/`, `scenes/` | Les questions et les dessins de la page d’accueil et de l’application |
| `scripts/`, `pages/`, `pages-handover/`, `wrangler.toml` | La construction du site, les redirections et Cloudflare |
| `ios/` | L’application iPhone ([mode d’emploi](ios/README.md)) |
| `src/`, `index.html`, `server/`, `workers/`, `worker.js` | L’entraînement web retiré et sa correction par l’IA |
| `tests/` | Les tests |

Pour republier l’entraînement web et sa correction par l’IA : `git revert` du commit « Retire the web trainer », puis push sur `main`.

### Commandes

Avec Node 20 ou plus récent :

```bash
npm install
npm test               # tests Vitest
npm run build:landing  # page d’accueil, dans public/trois-points/
npm run build:site     # site publié, dans dist-pages/
npm run build:old      # redirections de l’ancienne adresse Worker, dans dist/
npm run build:handover # redirections de l’ancienne adresse Pages, dans dist-handover/
npm run dev            # entraînement retiré, en local sur http://localhost:3000, sans l’IA
```

`build:landing` et les tests à l’écran de la page d’accueil (`node landing/test.mjs`, après `build:landing`) demandent en plus Playwright et son navigateur Chromium, absents de `package.json`.

### Tests et publication

`npm test` vérifie entre autres les scénarios par rapport au texte de la banque officielle, les redirections et les liens du site construit. GitHub lance ces tests sur `main`, sur les branches `feat/**` et `fix/**`, et sur les demandes de fusion vers `main`. L’application iPhone a ses propres tests (`.github/workflows/ios.yml`).

**Un push sur `main` publie.** Le site part sur Cloudflare après les tests et la construction (`.github/workflows/ci.yml`), puis une vérification de la nouvelle adresse (`scripts/check-new-address.sh`). Le dossier `docs/` part sur GitHub Pages.

## Licence

Code sous licence MIT. Les questions et les réponses officielles appartiennent à leur source.
