# 100 Vérifs sur l'App Store

## La fiche

**Titre** (21 sur 30) : `100 Vérifs : permis B`

**Sous-titre** (29 sur 30) : `Tire un numéro, réponds juste`

**Mots-clés** (sans espace après les virgules) :

`vérifications,examen,conduite,voiture,moteur,voyant,auto-école,secours,sécurité,question,compteur`

**Description** :

> Le jour de l'examen, l'inspecteur lit les deux derniers chiffres du compteur et te pose trois questions sur la voiture. Trois points à prendre.
>
> Ici, tu tires un numéro et tu réponds comme le jour J.
>
> Le geste : tu touches la bonne pièce sur le dessin.
> La sécurité routière et les premiers secours : tu réponds de mémoire, à voix haute ou par écrit, puis tu coches ce que tu as dit.
> Ce que tu rates revient, posé autrement, jusqu'à ce que ça rentre.
>
> Les 100 scénarios. Une jauge qui te dit où tu en es. Ta date d'examen, si tu en as une.
>
> Gratuit, sans compte, sans publicité, sans connexion.
>
> 100 Vérifs est une application indépendante, sans lien avec l'administration. Les questions et les réponses viennent de la banque des vérifications du permis B publiée par la Délégation à la sécurité routière, édition de janvier 2018.

**Catégorie** : Éducation. Pas de catégorie secondaire.

**URL d'assistance** : https://100verifs.pages.dev/aide

**URL de confidentialité** : https://100verifs.pages.dev/confidentialite

Le site n'est pas encore en ligne. Les deux pages doivent répondre avant d'envoyer l'app en validation.

## Classification par âge

Au questionnaire, réponds « Non » ou « Aucun » partout : pas de violence, pas de contenu sexuel, pas de jeu d'argent, pas de contenu publié par les utilisateurs, pas de messagerie, pas de publicité, pas de navigateur intégré.

Une exception à regarder : l'app pose des questions de premiers secours. À la ligne sur les informations médicales, je répondrais « Rare ou modéré », parce que c'est la vérité. Accepte l'âge que le formulaire calcule.

## Confidentialité de l'app

« Données non collectées ». L'app n'envoie rien. Les deux liens des Réglages s'ouvrent dans le navigateur.

Chiffrement : déjà déclaré dans l'app (aucun chiffrement soumis à déclaration), la question ne devrait pas revenir à chaque envoi.

## Notes pour la validation

À coller en anglais dans « Notes », c'est plus sûr pour l'équipe de validation :

> 100 Vérifs is a free study app, in French, for the vehicle check questions of the French car driving test. No account, no login, no purchase, no ads, no data collection. It works offline. It is an independent app, not affiliated with any public authority. Questions and official answers come from the public question bank of the French road safety delegation (January 2018 edition); drawings and explanations are our own. To try it: tap "Commencer", then "Lancer le compteur".

## Captures d'écran

Pas besoin pour TestFlight. Pour la validation, il faut des captures d'iPhone 6,9 pouces (1320 x 2868) : télécharge `screenshots` sur la dernière exécution du workflow iOS dans GitHub, dossier `shots/large`. Les fichiers de `Captures/` sont réduits de moitié, pour le site.

## Premier envoi depuis Xcode

Avant de commencer : un compte Apple Developer actif, et Xcode 26 ou plus récent.

1. Sur [appstoreconnect.apple.com](https://appstoreconnect.apple.com), ouvre **Apps**, puis **+**, puis **Nouvelle app**. Plateforme iOS, nom `100 Vérifs : permis B`, langue principale français, identifiant de lot `com.playgroundagc.CentVerifs`, SKU `centverifs`.
   Si l'identifiant n'est pas dans la liste, fais d'abord les étapes 2 et 3 (Xcode l'enregistre tout seul), puis reviens ici. Vérifie bien son orthographe : après le premier envoi, il ne change plus jamais.
2. Ouvre `ios/TroisPoints.xcodeproj`. Dans Xcode, **Settings**, **Accounts** : connecte ton compte Apple.
3. Clique sur le projet, cible `TroisPoints`, onglet **Signing & Capabilities** : « Automatically manage signing » coché, et ton équipe.
4. En haut, schéma `TroisPoints`, destination **Any iOS Device (arm64)**.
5. Menu **Product**, puis **Archive**.
6. La fenêtre **Organizer** s'ouvre. **Distribute App**, **App Store Connect**, **Distribute**.
7. Attends le mail d'Apple qui dit que le traitement est fini, en général quelques minutes.

Aux envois suivants, le numéro de build doit monter (`CURRENT_PROJECT_VERSION`, onglet **General**). Xcode propose souvent de le faire à ta place.

## Installer avec TestFlight

1. Dans App Store Connect, ouvre l'app, onglet **TestFlight**.
2. Sous **Tests internes**, **+** pour créer un groupe, puis ajoute-toi comme testeur.
3. Ajoute le build au groupe s'il n'y est pas déjà.
4. Sur ton iPhone, installe l'app **TestFlight** depuis l'App Store.
5. Ouvre l'invitation reçue par mail, **Voir dans TestFlight**, puis **Installer**.

Pour des testeurs hors de ton équipe (**Tests externes**), Apple valide d'abord le premier build. Compte un jour ou deux.
