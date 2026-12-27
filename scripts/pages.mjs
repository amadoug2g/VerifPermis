// The two pages Apple asks for, /confidentialite and /aide. Plain HTML, no script.
// Every sentence about data describes the code: change them together.
import { CONTACT, OPEN_SCENARIOS, PRODUCT_NAME } from '../site.config.mjs';
import { NEW } from './rewrite-landing.mjs';
import { fontHead } from '../landing/fonts.mjs';
import { playableScenarios } from '../landing/playable.mjs';
import { OLD_ADDRESSES } from './addresses.mjs';
import { PLAY } from './redirects.mjs';

const UPDATED = '26 décembre 2026';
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
<footer><a href="/">Accueil</a><a href="${PLAY}">T’entraîner</a><a href="/confidentialite">Confidentialité</a><a href="/aide">Aide</a></footer>
</body>
</html>
`;

/** A production build needs the contact; local and preview builds may say they go without. */
export const lacksContact = (contact = CONTACT, argv = process.argv) => !contact && !argv.includes('--allow-empty-contact');

export function renderPages({ contact = CONTACT, open = OPEN_SCENARIOS } = {}) {
  const demo = open !== 'all';
  const n = playableScenarios(open).length;
  const formerPages = new URL(OLD_ADDRESSES.pages).host;
  const privacy = `<h1>Confidentialité</h1>
<p>Mise à jour : ${UPDATED}.</p>
<p><b>En bref : pas de compte, pas de publicité, pas de mesure d’audience. L’app n’envoie rien d’elle-même. Le site n’enregistre rien dans ton navigateur. Il n’envoie que le contenu de son formulaire, une fois validé. Les réponses aux scénarios ne partent pas.</b></p>

<h2>L’app iPhone</h2>
<p>Elle n’envoie rien d’elle-même et fonctionne sans réseau. Elle garde sur ton iPhone :</p>
<ul>
<li>ta progression : les questions réussies ou ratées, les révisions prévues, les scénarios faits, la séance en cours et la réponse en cours d’écriture ;</li>
<li>tes réglages : la date de l’examen, le rappel et son heure, les vibrations, la plage de numéros choisie ;</li>
<li>autour de l’examen : la préparation et le nombre de scénarios faits au jour de la date saisie et, après l’examen, le résultat aux vérifications s’il est noté.</li>
</ul>
<p>Le rappel, et la question sur le résultat le lendemain de l’examen, sont des notifications programmées par l’iPhone lui-même, sans serveur. Si la sauvegarde de l’iPhone est activée, sur iCloud ou sur un ordinateur, elle peut contenir ces données.</p>

<h2>Les mails envoyés depuis l’app</h2>
<p>L’app propose deux mails préremplis : « Signaler un problème » sous une réponse, et « Envoyer mon résultat » après l’examen. Rien ne part sans un envoi de ta part, et tout le texte est visible avant.</p>
<ul>
<li>Un signalement contient le numéro du scénario et de la question, le texte de la question, son identifiant, la version de l’app et celle d’iOS. Rien sur ta progression ni sur tes réponses.</li>
<li>Un résultat contient le score sur 3, la préparation et le nombre de scénarios faits au jour de l’examen, et ton commentaire s’il y en a un.</li>
</ul>
<p>Avec le mail, nous recevons ton adresse et, le cas échéant, ta signature. Elle sert à traiter le message et à répondre ; un résultat sert à vérifier que l’app prépare vraiment à l’examen. Les mails arrivent dans une boîte Gmail (Google). Ils sont gardés le temps de les traiter, puis supprimés. Suppression plus tôt sur demande, à la même adresse.</p>

<h2>Le site aujourd’hui</h2>
<p>La page d’accueil permet de jouer des scénarios. Ce qui est touché ou coché dans les scénarios reste dans la page et disparaît à sa fermeture. Le site ne pose pas de cookie et n’écrit rien dans le stockage de ton navigateur.</p>

<h2>Le formulaire « Un e-mail le jour de la sortie »</h2>
<p>En bas de la page d’accueil, il sert à demander un message à la sortie de l’app iPhone. Il envoie ton adresse e-mail et, au choix, ton type de téléphone, la date de ton examen et, si la case est cochée, l’envie de tester l’app avant sa sortie. Le formulaire note aussi s’il a été ouvert depuis le haut ou le bas de la page.</p>
<p>L’envoyer, c’est accepter de recevoir ce message. Si la case est cochée, c’est aussi accepter qu’on puisse t’écrire au sujet de ce test, sans que ce soit promis. Cet accord se retire à tout moment : écris à ${contactLine(contact)}.</p>
<p>La demande passe par notre serveur, chez Cloudflare, puis par Resend, un service d’envoi d’e-mails situé aux États-Unis, jusqu’à notre boîte e-mail. Le site n’en garde rien. Resend et le service de la boîte e-mail en conservent une trace selon leurs propres règles.</p>
<p>Contre les abus, le serveur compte les envois par adresse IP sur une heure au plus. Ce compte reste en mémoire et n’est écrit nulle part.</p>
<p>Ton adresse est supprimée de notre boîte après le message de sortie, ou avant sur simple demande.</p>

<h2>L’ancien entraînement sur le web : ce qui reste chez toi</h2>
<p>Le site a proposé un entraînement avec des réponses écrites. Il a été retiré. S’il a servi dans ton navigateur, des données y sont encore, sur ton appareil seulement : scores, historique, dates de révision, séance en cours, réponses soumises à la correction et thème clair ou sombre. Plus aucune page du site ne les lit ni ne les envoie.</p>
<p>Pour les effacer, supprime dans les réglages de ton navigateur les données des sites ${new URL(NEW).host} et, pour les adresses précédentes, ${formerPages} et celle qui finit par workers.dev. Effacer toutes les données de navigation les supprime aussi.</p>

<h2>L’ancienne correction par l’IA</h2>
<p>Elle est arrêtée : le site n’envoie plus de réponse à une IA. Quand une correction était demandée, la question, la réponse officielle et le texte saisi passaient par notre serveur, chez Cloudflare, et un modèle d’IA de Cloudflare (Workers AI) les lisait. Notre code n’enregistrait pas ta réponse sur le serveur.</p>
<p>Pour éviter les abus, le serveur comptait les demandes avec une empreinte (un hachage) de l’adresse IP. Une empreinte n’est pas anonyme au sens de la loi. Ce compteur était effacé juste après la fin de la journée (heure UTC).</p>

<h2>L’hébergeur</h2>
<p>Le site est hébergé par Cloudflare, qui reçoit ton adresse IP pour t’envoyer les pages et tient ses propres journaux techniques, selon ses règles et ses durées.</p>
<p>La signature en bas de la page d’accueil mène à signed-ace.vercel.app, un autre site de la personne qui fait ${PRODUCT_NAME}, hébergé par Vercel. Dès qu’elle est survolée, touchée ou sélectionnée, ton navigateur prépare cette page : Vercel reçoit alors ton adresse IP.</p>

<h2>Tout effacer</h2>
<p>Sur l’iPhone, « Remettre à zéro » dans les Réglages de l’app efface ta progression. Supprimer l’app efface tout ce qu’elle a enregistré sur l’appareil. Sur ton appareil peuvent encore rester les données de l’ancien entraînement du site et, dans ta messagerie, les mails envoyés. Pour une demande envoyée par le formulaire ou un mail envoyé depuis l’app, écris-nous. Tout cela est décrit plus haut.</p>

<h2>Tes droits</h2>
<p>Pour voir, corriger ou effacer les données qui te concernent, ou t’opposer à leur traitement, écris à ${contactLine(contact)}.</p>
<p>Réponse insatisfaisante ? La CNIL (cnil.fr) peut être saisie.</p>`;

  const help = `<h1>Aide</h1>

<h2>Comment l’examinateur choisit-il les questions ?</h2>
<p>Il lit les deux derniers chiffres du compteur kilométrique, de 00 à 99. Ce numéro désigne trois questions : une vérification sur la voiture, une de sécurité routière, une de premiers secours.</p>

<h2>Comment sont comptés les points ?</h2>
<p>Un point par question, trois au maximum. Dans l’app, pour montrer une pièce, seul le premier essai compte. Pour les réponses à dire, compare avec les points attendus et coche les points cités. La page d’accueil du site compte de la même façon.</p>
<h2>Que peut-on faire sur le site ?</h2>
<p>La <a href="${PLAY}">page d’accueil</a> permet de jouer ${n} scénarios${demo ? ' d’exemple' : ''} en entier, sans compte, et sans rien enregistrer. En bas de la page, un formulaire permet de demander un e-mail à la sortie de l’app (voir <a href="/confidentialite">Confidentialité</a>). Les 100 scénarios et les révisions sont dans l’app iPhone, qui n’est pas encore dans l’App Store.</p>

<h2>Comment tout remettre à zéro ?</h2>
<p>Dans l’app : Réglages, puis « Remettre à zéro ». Le site n’enregistre rien dans ton navigateur. Pour les données de l’ancien entraînement, voir <a href="/confidentialite">Confidentialité</a>.</p>

<h2>Comment marche le rappel ?</h2>
<p>Il n’existe que dans l’app. Active « Un rappel chaque jour » dans les Réglages et choisis l’heure. S’il ne sonne pas, vérifie que les notifications sont autorisées dans les Réglages de l’iPhone.</p>

<h2>Comment signaler un problème ?</h2>
<p>Dans l’app, touche « Signaler un problème » sous la réponse, pendant une séance ou dans « Les scénarios ». Un mail prérempli s’ouvre : ajoute le message et envoie-le. Sans compte dans l’app Mail, l’adresse et le texte sont à copier. Sans l’app, écris à ${contactLine(contact)} avec le numéro du scénario et la question.</p>

<h2>Une règle a changé ?</h2>
<p>Les questions viennent de la banque de la Sécurité routière, édition 2018. Quand nous savons qu’une règle a changé, une note le dit dans l’app. Une autre à signaler ? Écris-nous. Pour l’examen, demande à ton moniteur.</p>

<h2>Quels iPhone sont compatibles ?</h2>
<p>L’app n’est pas encore dans l’App Store. Elle marchera sur les iPhone avec iOS 17 ou plus. Pas de version iPad dédiée.</p>

<h2>Et le jour de l’examen ?</h2>
<p>Dans l’app, les révisions s’arrêtent la veille. Elle ne remplace pas ton moniteur : les commandes changent de place d’une voiture à l’autre, alors repère-les dans la voiture de ton examen.</p>

<h2>Nous écrire</h2>
<p>${contactLine(contact)}. ${esc(PRODUCT_NAME)} est un projet indépendant, sans lien avec l’État.</p>`;

  return {
    'confidentialite.html': page('confidentialite', 'Confidentialité', `Permis B : ce que ${PRODUCT_NAME} garde sur ton iPhone, ce que fait le site et comment tout effacer.`, privacy),
    'aide.html': page('aide', 'Aide', `Les réponses aux questions sur ${PRODUCT_NAME}, pour le permis B : le tirage, les points, la remise à zéro, les rappels.`, help),
  };
}
