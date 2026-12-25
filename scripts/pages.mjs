// The two pages Apple asks for, /confidentialite and /aide. Plain HTML, no script.
// Every sentence about data describes the code: change them together.
import { CONTACT, OPEN_SCENARIOS, PRODUCT_NAME } from '../site.config.mjs';
import { NEW } from './rewrite-landing.mjs';
import { fontHead } from '../landing/fonts.mjs';

const UPDATED = '25 décembre 2026';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const typo = (s) => s.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

const contactLine = (contact) => {
  if (!contact) return '<b class="todo">[contact à renseigner]</b>';
  const href = /^https?:/.test(contact) ? contact : `mailto:${contact}`;
  return `<a href="${esc(href)}">${esc(contact)}</a>`;
};

const page = (slug, title, description, body) => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title} · ${esc(PRODUCT_NAME)}, permis B</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${NEW}${slug}">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#0E1013">
<link rel="icon" href="/favicon.ico">
${fontHead('/fonts/', ['B612'])}
<style>
body{margin:0;background:#0E1013;color:#F5F6F7;font:400 1rem/1.6 "B612",system-ui,sans-serif;-webkit-text-size-adjust:100%}
header,main,footer{max-width:40rem;margin:0 auto;padding-left:20px;padding-right:20px;overflow-wrap:break-word}
header{padding-top:max(16px,env(safe-area-inset-top))}
a{color:#F5F6F7;text-underline-offset:4px}
header a,footer a{display:inline-flex;align-items:center;min-height:44px;min-width:44px}
header a{gap:10px;font-weight:700;text-decoration:none}
i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#30D158;margin-right:3px}
i:last-of-type{margin-right:0}
h1{font-size:clamp(2rem,7vw,2.8rem);line-height:1.12;margin:32px 0 8px}
h2{font-size:1.2rem;line-height:1.3;margin:36px 0 8px}
p,ul{margin:0 0 12px;color:#A9B0BA}
ul{padding-left:20px}
b,main a{color:#F5F6F7}
.todo{color:#FF9F0A}
footer{border-top:1px solid #2C3138;margin-top:48px;padding-top:12px;padding-bottom:32px;display:flex;flex-wrap:wrap;gap:0 24px;font-size:.875rem}
:focus-visible{outline:3px solid #409CFF;outline-offset:3px}
</style>
</head>
<body>
<header><a href="/"><span aria-hidden="true"><i></i><i></i><i></i></span>${esc(PRODUCT_NAME)}</a></header>
<main>
${typo(body)}
</main>
<footer><a href="/">Accueil</a><a href="/entrainement/">T’entraîner</a><a href="/confidentialite">Confidentialité</a><a href="/aide">Aide</a></footer>
</body>
</html>
`;

/** A production build needs the contact; local and preview builds may say they go without. */
export const lacksContact = (contact = CONTACT, argv = process.argv) => !contact && !argv.includes('--allow-empty-contact');

export function renderPages({ contact = CONTACT, open = OPEN_SCENARIOS } = {}) {
  const demo = open !== 'all';
  const privacy = `<h1>Confidentialité</h1>
<p>Mise à jour : ${UPDATED}.</p>
<p><b>En bref : pas de compte, pas de publicité, pas de mesure d’audience. L’app ne collecte rien. Le site n’envoie ta réponse que si tu demandes la correction par l’IA.</b></p>

<h2>L’app iPhone</h2>
<p>Elle n’envoie rien et fonctionne sans réseau. Elle garde sur ton iPhone :</p>
<ul>
<li>ta progression : les questions réussies ou ratées, les révisions prévues, les scénarios faits, la séance en cours et la réponse que tu es en train d’écrire ;</li>
<li>tes réglages : la date de l’examen, le rappel et son heure, les vibrations, la plage de numéros choisie.</li>
</ul>
<p>Le rappel est une notification programmée par l’iPhone lui-même, sans serveur. La sauvegarde de ton iPhone, sur iCloud ou sur un ordinateur, peut contenir ces données si tu l’as activée.</p>

<h2>Le site : ce qui reste dans ton navigateur</h2>
<p>Le site d’entraînement enregistre dans ton navigateur (stockage local) tes scores, ton historique, tes dates de révision, la séance en cours, les réponses que tu as fait corriger et le thème clair ou sombre. Il ne pose pas de cookie. La page d’accueil n’enregistre rien de nouveau : elle reprend seulement, si tu arrives d’une ancienne adresse, la progression que tu y avais.</p>
<p>Si tu viens d’une ancienne adresse du site, ta progression passe d’une adresse à l’autre dans la partie du lien située après le signe #, que le navigateur n’envoie à aucun serveur.</p>

<h2>La correction par l’IA</h2>
<p>Seulement quand tu appuies sur « Évaluer par l’IA », le site envoie la question, la réponse officielle et ce que tu as écrit à notre serveur, chez Cloudflare. Un modèle d’IA de Cloudflare (Workers AI) les lit pour te corriger. Notre code n’enregistre pas ta réponse sur le serveur. N’écris rien de personnel dans ce champ.</p>
<p>Pour éviter les abus, le serveur calcule une empreinte (un hachage) de ton adresse IP et compte tes demandes avec. Une empreinte n’est pas anonyme au sens de la loi. Le compteur est effacé juste après la fin de la journée (heure UTC). Si tu n’utilises pas l’IA, ce compteur n’existe pas.</p>

<h2>L’hébergeur</h2>
<p>Le site est hébergé par Cloudflare, qui reçoit ton adresse IP pour t’envoyer les pages et tient ses propres journaux techniques, selon ses règles et ses durées.</p>

<h2>Tout effacer</h2>
<p>Sur l’iPhone, « Remettre à zéro » dans les Réglages de l’app efface ta progression. Supprimer l’app efface tout ce qu’elle a enregistré sur l’appareil. Sur le site, efface les données de ce site dans les réglages de ton navigateur. Le bouton « Effacer » de l’historique ne vide que l’historique.</p>

<h2>Tes droits</h2>
<p>Tu peux demander à voir, corriger ou effacer les données qui te concernent, ou t’opposer à leur traitement : ${contactLine(contact)}.</p>
<p>Si la réponse ne te convient pas, tu peux saisir la CNIL (cnil.fr).</p>`;

  const help = `<h1>Aide</h1>

<h2>Comment l’examinateur choisit-il les questions ?</h2>
<p>Il lit les deux derniers chiffres du compteur kilométrique, de 00 à 99. Ce numéro désigne trois questions : une vérification sur la voiture, une de sécurité routière, une de premiers secours.</p>

<h2>Comment sont comptés les points ?</h2>
<p>Un point par question, trois au maximum. Dans l’app, pour montrer une pièce, seul le premier essai compte. Pour les réponses à dire, tu compares avec les points attendus et tu coches ceux que tu as dits. Sur le site, tu te notes toi-même ou tu demandes à l’IA, qui peut se tromper.</p>
${demo ? `
<h2>Pourquoi n’y a-t-il que ${open.length} scénarios sur le site ?</h2>
<p>Ce sont des exemples pour essayer. Les 100 arrivent dans l’app iPhone.</p>
` : ''}
<h2>Comment tout remettre à zéro ?</h2>
<p>Dans l’app : Réglages, puis « Remettre à zéro ». Sur le site : efface les données du site dans les réglages de ton navigateur.</p>

<h2>Comment marche le rappel ?</h2>
<p>Il n’existe que dans l’app. Active « Un rappel chaque jour » dans les Réglages et choisis l’heure. S’il ne sonne pas, vérifie que les notifications sont autorisées dans les Réglages de l’iPhone.</p>

<h2>Une réponse te paraît fausse ?</h2>
<p>Écris-nous avec le numéro du scénario et la question : ${contactLine(contact)}.</p>

<h2>Une règle a changé ?</h2>
<p>Les questions viennent de la banque de la Sécurité routière, édition 2018. Quand nous savons qu’une règle a changé, une note le dit dans l’app. Si tu en repères une autre, écris-nous. Pour l’examen, demande à ton moniteur.</p>

<h2>Quels iPhone sont compatibles ?</h2>
<p>L’app n’est pas encore dans l’App Store. Elle marchera sur les iPhone avec iOS 17 ou plus. Pas de version iPad dédiée.</p>

<h2>Et le jour de l’examen ?</h2>
<p>Dans l’app, les révisions s’arrêtent la veille. Elle ne remplace pas ton moniteur : les commandes changent de place d’une voiture à l’autre, alors repère-les dans celle avec laquelle tu passes.</p>

<h2>Nous écrire</h2>
<p>${contactLine(contact)}. ${esc(PRODUCT_NAME)} est un projet indépendant, sans lien avec l’État.</p>`;

  return {
    'confidentialite.html': page('confidentialite', 'Confidentialité', `Permis B : ce que ${PRODUCT_NAME} garde sur ton iPhone et dans ton navigateur, ce qui est envoyé et comment tout effacer.`, privacy),
    'aide.html': page('aide', 'Aide', `Les réponses aux questions sur ${PRODUCT_NAME}, pour le permis B : le tirage, les points, la remise à zéro, les rappels.`, help),
  };
}
