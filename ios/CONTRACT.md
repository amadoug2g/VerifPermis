# 100 Vérifs : contrat du projet

Nom final : « 100 Vérifs » (le projet Xcode garde le nom interne `TroisPoints`). App iPhone gratuite, hors ligne, sans compte, sans pub, sans mesure d'audience.

**Pour qui, pour quoi :** pour l'élève qui passe bientôt le permis B et veut gagner les 3 points des vérifications en comprenant, pas en récitant.

## Le produit

L'examinateur lit les deux derniers chiffres du compteur : c'est le scénario. Trois questions, un point chacune.

1. **Le geste.** L'élève touche la bonne pièce dans la voiture. L'app note seule : la bonne pièce est connue. Seul le premier essai compte. Une question de couleur propose un choix.
2. **La sécurité routière** et 3. **les premiers secours.** L'élève répond de mémoire, à voix haute (sans micro) ou par écrit. Il découvre ensuite les points attendus, coche ceux qu'il a dits et valide. L'app ne prétend jamais juger une phrase : le test à l'aveugle a donné 26 % de mauvaises réponses acceptées.

Une question ratée revient, posée autrement. Le rappel se fait par question unique et non par scénario : les 300 questions se répètent beaucoup.

## Écrans

| Écran | Ce qu'il fait |
|---|---|
| Accueil | Le combiné de la voiture. Compteur kilométrique, jauge « Prêt », une action principale : lancer le compteur. Une seconde : réviser ce qui doit revenir. |
| Épreuve | Les trois questions, puis le résultat sur 3 au compteur. |
| Révision | Questions dues, courtes sessions. |
| Les 100 | Grille 00 à 99, état de chaque scénario, lecture libre avec réponse révélée, choix d'une plage. |
| Réglages | Date d'examen, rappel, vibrations, remise à zéro, sources, signature acé. |

## Direction artistique : « Contact mis »

Un combiné de bord la nuit, au moment où l'on tourne la clé. Précis, adulte, matériel. Les modèles : le combiné d'une bonne voiture, Apple Fitness pour les jauges, Apple Plans pour la clarté.

- **Interdits :** contours noirs épais, formes gonflées, mascotte, confettis, émojis, aplats de jouet, dégradés violets, cartes empilées, slogans, tirets cadratins, points d'exclamation.
- **Dessin :** proportions réelles, une lumière venant du haut à gauche, matières sobres (plastique grainé, verre, métal), traits fins, ombres douces. Les symboles des voyants suivent la norme ISO 2575.
- **Couleurs :** asphalte `#0E1013`, surface `#181B20`, filet `#2C3138`, blanc `#F5F6F7`, texte doux `#A9B0BA`, bleu panneau `#1D4FD7`, jaune action `#FFD21F` (un seul élément par écran), rouge carrosserie `#B3261E`. Voyants : rouge `#FF453A`, orange `#FF9F0A`, vert `#30D158`, bleu `#409CFF`.
- **Lettres :** police système. Chiffres du compteur à chasse fixe.
- **Mouvement :** inertie mécanique pour le compteur, ressort court ailleurs. Reduce Motion : fondu seul.
- **Vibration :** un cran par chiffre, un choc net sur la bonne pièce.
- **Ton :** tutoiement, phrases courtes, jamais de reproche.

## Données : `content/content.json`

```json
{
  "version": 1,
  "questions": {
    "geste-reglage-feux": {
      "id": "geste-reglage-feux",
      "kind": "tap | choice | recall",
      "theme": "interieur | exterieur | securite | secours",
      "ask": "texte officiel de la question",
      "reask": "la même question posée autrement, tutoiement",
      "answer": "réponse officielle",
      "why": "une ou deux phrases qui font comprendre",
      "scene": "poste", "targets": ["headlamp_level"],
      "choices": ["Rouge", "Orange"], "correct": 0,
      "points": [{ "text": "Alerter les secours", "required": true }],
      "need": 2,
      "note": "remarque de contenu éventuelle"
    }
  },
  "scenarios": [{ "number": "01", "questions": ["id geste", "id sécurité", "id secours"] }]
}
```

`scene` et `targets` seulement pour `tap`. `choices` et `correct` seulement pour `choice`. `points` seulement pour `recall`. `need` : nombre de points suffisants quand la question en demande N parmi plusieurs, sinon absent.

## Scènes : `scenes/`

Huit scènes au format portrait 4:5, dessinées en SVG, exportées en PNG 1200 × 1500 dans `scenes/out/<scene>.png`. `scenes/scenes.json` donne pour chaque pièce : `id`, `scene`, `name` (nom français avec article), `role` (à quoi elle sert, une phrase), `look` (description neutre pour VoiceOver, sans donner la réponse), `frame` ([x, y, largeur, hauteur] entre 0 et 1), `corner` (0 à 1, 1 = ovale). Aucune zone sous 0,115 en largeur ni 0,092 en hauteur (44 points sur un iPhone de 390 points), aucun chevauchement.

| Scène | Pièces |
|---|---|
| `poste` combiné et volant | `headlamp_level` `horn` `wheel_adjust` `light_stalk` `wiper_stalk` `cruise` `limiter` `fuel_gauge` `speedometer` |
| `voyants` gros plan du combiné | `light_oil` `light_battery` `light_brake` `light_temp` `light_door` `light_belt` `light_rearfog` `light_highbeam` `light_tpms` `light_indicator` |
| `console` planche centrale | `hazard_switch` `rear_defrost` `windscreen_air` `recirc` `fan` `temperature` `airbag_off` `ac` |
| `capot` moteur | `washer_fill` `brake_fluid` `coolant` `oil_dipstick` `oil_fill` `battery` `air_filter` `front_bulb` `bonnet_latch` |
| `avant` face avant | `plate_front` `wipers_front` `indicator_front` `headlamp` `drl` `washer_jets` `fog_front` `bonnet` |
| `arriere` face arrière | `plate_rear` `plate_light` `wiper_rear` `indicator_rear` `brake_light` `rear_fog` `reversing_light` `position_rear` `reflector` `boot` |
| `cote` flanc et portière ouverte | `tyre_sidewall` `tyre_twi` `fuel_flap` `pressure_plate` `child_lock` `door_handle` |
| `habitacle` cabine et rangements | `mirror` `headrest` `isofix` `vest` `triangle` `documents` `breathalyser` `seatbelt` |

Quand deux pièces symétriques existent (feux), la zone couvre celle de gauche et `mirrors` donne celle de droite, même format que `frame`.

## App

- Dossier `ios/`, SwiftUI, Swift 6, iPhone, portrait, iOS 17 minimum, aucune dépendance. Verre d'iOS 26 seulement si disponible.
- Projet Xcode à dossiers synchronisés (`objectVersion = 77`), comme Fortress. Équipe `Q6J6G98354`, identifiant `com.playgroundagc.CentVerifs`.
- `ios/Core` : paquet Swift sans interface (contenu, rappel espacé, épreuve, progression), couvert par des tests.
- Progression dans un fichier JSON local versionné. Un fichier illisible est mis de côté, jamais écrasé.
- Accessibilité : VoiceOver complet, Dynamic Type jusqu'à AX3, contraste, Reduce Motion.
- `.github/workflows/ios.yml` : à chaque push touchant `ios/`, `content/` ou `scenes/`, tests puis captures d'écran du simulateur.

## Hors périmètre, pour plus tard

Moto, camion, bus. Compte et synchronisation. Vidéos. Notation automatique des phrases. Android natif.
