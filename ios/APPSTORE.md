# 100 Vérifs sur l'App Store

## La fiche

**Titre** (21 sur 30) : `100 Vérifs : permis B`

**Sous-titre** (29 sur 30) : `Les questions de vérification`

**Mots-clés** (83 sur 100, sans espace après les virgules) :

`examen,conduite,voiture,moteur,voyant,auto-école,secours,sécurité,compteur,révision`

**Description** :

> Le jour de l'examen, l'inspecteur lit les deux derniers chiffres du compteur et te pose trois questions sur la voiture. Trois points à prendre.
>
> Ici, tire un numéro et réponds comme le jour J.
>
> Le geste : touche la bonne pièce sur le dessin.
> La sécurité routière et les premiers secours : réponds de mémoire, à voix haute ou par écrit, puis coche les points cités.
> Une question ratée revient, posée autrement, jusqu'à ce que ça rentre.
>
> Les 100 scénarios, une jauge pour suivre ton niveau, et ta date d'examen si elle est fixée.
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

« Données non collectées ». L'app n'envoie rien d'elle-même et le manifeste `PrivacyInfo.xcprivacy` reste sans données collectées. Les liens des Réglages s'ouvrent dans le navigateur.

Les deux mails (signaler un problème, envoyer son résultat) sont écrits et envoyés par la personne. La réponse repose sur la règle d'Apple « Optional disclosure » (page [App privacy details](https://developer.apple.com/app-store/app-privacy-details/), lue le 26 décembre 2026) : une donnée n'a pas à être déclarée si les quatre conditions sont réunies.

1. Pas de pistage.
2. Pas de publicité, de marketing ni d'« autres finalités ».
3. Envoi rare, facultatif, hors de la fonction principale.
4. Texte fourni dans l'interface, visible en entier, avec l'adresse de l'expéditeur affichée, et un envoi voulu à chaque fois. La fenêtre Mail affiche l'adresse dans « De ».

C'est mon interprétation, pas un avis juridique. Le point le plus discutable est le mail du résultat, qui sert à juger si l'app marche. En cas de doute, la déclaration prudente est : Coordonnées, adresse e-mail, et Contenu utilisateur, assistance client, liés à l'identité, sans pistage.

Chiffrement : déjà déclaré dans l'app (aucun chiffrement soumis à déclaration), la question ne devrait pas revenir à chaque envoi.

## Notes pour la validation

À coller en anglais dans « Notes », c'est plus sûr pour l'équipe de validation :

> 100 Vérifs is a free study app, in French, for the vehicle check questions of the French car driving test. No account, no login, no purchase, no ads, no data collection. It works offline. The app sends nothing by itself: the user may write to us by email, from a prefilled message they see and send themselves (to report a problem on a question, or to share their exam score). It is an independent app, not affiliated with any public authority. Questions and official answers come from the public question bank of the French road safety delegation (January 2018 edition); drawings and explanations are our own. To try it: tap "Commencer", then "Lancer le compteur".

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

## Envoyer une nouvelle version

Le numéro de build est déjà passé à 2 dans le projet. Les données du build 1 restent sur l'iPhone.

1. Récupère la dernière version du dépôt, puis ouvre `ios/TroisPoints.xcodeproj`.
2. Cible `TroisPoints`, onglet **General** : **Version** 1.0, **Build** plus grand que celui du dernier envoi.
3. Schéma `TroisPoints`, destination **Any iOS Device (arm64)**.
4. **Product**, **Archive**, puis **Distribute App**, **App Store Connect**, **Distribute**.
5. Attends le mail de fin de traitement.
6. App Store Connect, onglet **TestFlight** : vérifie que le build est dans le groupe interne, ajoute-le sinon.
7. Sur l'iPhone, dans **TestFlight**, touche **Mettre à jour**.

## TestFlight pour des testeurs extérieurs

**Pas essayé** : ces étapes viennent de ma connaissance d'App Store Connect, les noms des boutons peuvent différer.

1. Onglet **TestFlight**, **Informations de test** (Test Information) : remplis la description bêta ci-dessous, l'adresse de retour (`amadoug.uk@gmail.com`), l'URL de confidentialité et les coordonnées pour la validation. Pas de compte de démonstration à fournir.
2. Sous **Tests externes**, **+** pour créer un groupe.
3. Ajoute le build au groupe et remplis « Ce qu'il faut tester ».
4. **Envoyer en validation** (Submit for Beta App Review). Compte un jour ou deux pour le premier build.
5. Une fois validé, invite les testeurs par mail, ou active le **lien public** et partage-le.

**Description bêta** :

> 100 Vérifs aide à réviser les vérifications du permis B : un numéro tiré au compteur, trois questions, les 100 scénarios de la banque officielle. Application indépendante, gratuite, sans compte, qui fonctionne sans connexion.

**Ce qu'il faut tester** :

> Lance le compteur et fais quelques scénarios, sur plusieurs jours.
> Une réponse fausse, un dessin peu clair, une phrase bizarre ? Touche « Signaler un problème » sous la réponse.
> Après l'examen, note le résultat sur l'écran d'accueil et envoie-le : c'est ce qui montre si l'app prépare vraiment.
> Rien ne part sans un mail envoyé par toi.
