# 100 Vérifs, l'application iPhone

Elle prépare aux vérifications du permis B. Le projet, ses dossiers et ses modules gardent le nom interne `TroisPoints`. La mise en ligne est décrite dans `APPSTORE.md`. Swift 6, SwiftUI, iOS 17 ou plus, aucune dépendance. La spécification est dans `CONTRACT.md`.

## Ouvrir dans Xcode

Ouvrir `ios/TroisPoints.xcodeproj` avec Xcode 26 ou plus récent. Le paquet local `ios/Core` (contenu, rappel espacé, épreuve, progression) est déjà rattaché.

## Lancer sur son iPhone

1. Brancher l'iPhone et activer le mode développeur (Réglages, Confidentialité et sécurité).
2. Dans Xcode, choisir le schéma `TroisPoints` puis l'iPhone comme destination.
3. Dans « Signing & Capabilities », vérifier l'équipe. Avec un autre compte, choisir la sienne et changer l'identifiant `com.playgroundagc.CentVerifs` (seulement pour un essai : l’identifiant de la version publiée ne change plus).
4. Lancer avec ⌘R.

## Lancer les tests

Dans Xcode : ⌘U (tests de l'application et parcours à l'écran).

En ligne de commande :

```sh
swift test --package-path ios/Core
xcodebuild test -project ios/TroisPoints.xcodeproj -scheme TroisPoints -destination 'platform=iOS Simulator,name=iPhone 17 Pro'
```

GitHub les rejoue à chaque envoi (`.github/workflows/ios.yml`) et joint des captures de chaque écran, sur petit et grand iPhone et en très grands caractères.

En mode Debug, des arguments de lancement ouvrent un écran donné, sans toucher à la progression : `-uiTest -seed mid -screen exam-tap` (liste dans `App/DebugLaunch.swift`).

## D'où viennent les questions et les dessins

Ils ne sont pas dans `ios/`. À chaque compilation, `Scripts/copy-content.sh` copie dans l'application :

- `content/content.json` : les questions des 100 scénarios (`node content/validate.mjs` les vérifie) ;
- `scenes/scenes.json` et `scenes/out/*.png` : les huit dessins et leurs zones à toucher, produits par `scenes/build.mjs`.

Pour les modifier, changer ces sources puis recompiler.

## Icône

`Scripts/make-icon.py` la redessine (Python, Pillow et la police Inter).
