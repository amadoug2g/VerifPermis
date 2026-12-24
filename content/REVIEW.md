# Contenu à relire

Source d'autorité : `tests/fixtures/pdf-source.txt` (banque officielle, janvier 2018). Vérification : `node content/validate.mjs`.

## Écarts entre `src/data/scenarios.js` et le PDF

| Scénario | Écart | Choix dans content.json |
|---|---|---|
| 08, 70 q1 | La réponse omet « le niveau est entre le mini et le maxi » | PDF |
| 29 q3 | La réponse omet « vous m'entendez ? » | PDF |
| 13 q3 | La question omet « ou endroit dangereux » | PDF |
| 14 q3 | La question est tronquée (sans « danger réel, immédiat et non contrôlable ») | PDF |
| 11, 59 q3 | La réponse raccourcit « position stable sur le côté ou PLS » | PDF |
| 02 q2 | « lave-glace » ajouté à la question | Gardé, la question est sinon incompréhensible seule |
| 14, 74 q2 | « que d'habitude » ajouté | Retiré, « du clignotant » précisé |
| 04, 68 q1 | La réponse ajoute « sans coupure, boursouflure ni déformation » | PDF |
| 80 q3 | « comme » au lieu de « tels que » | PDF |
| q1 en général | Le PDF n'a souvent pas de réponse, le fichier en ajoute | Réponses courtes réécrites, consignes à l'examinateur retirées |
| 17, 77 q1 | L'éthylotest est dit « obligatoire » (absent du PDF) | Retiré |
| 99 q1 | La réponse n'est qu'une remarque | Réponse de 63, remarque en `note` |

## Choix éditoriaux

| Sujet | Choix |
|---|---|
| Questions à pronom ou ambiguës | Chose nommée dans `ask` (rétroviseur, feux, liquide, coffre, documents) |
| 15 contrôler et 75 compléter l'huile | Fusionnées (même réponse), `ask` dit « contrôler ou compléter » |
| 38/86 et 63/99 (pression des pneus) | Fusionnées, « avant chaque long trajet » facultatif |
| 37 et 87 (airbag) | Fusionnées, on garde « à l'avant » |
| 30/49/93 et 35 (allongé sur le dos) | Séparées : les réponses officielles diffèrent |
| 50 et 66/00 (lave-glace) | Séparées : absence de liquide et panne du dispositif |
| 06 q1 plaques | Une seule scène possible : plaque avant |
| 14 clignotants, 18 détresse | Cible : clignotant avant seulement, l'arrière serait aussi juste |
| 30 feux de position | Cible : arrière seulement (pas de veilleuse avant dans `avant`) |
| 48, 64 capot | Cible `avant/bonnet`, pas `capot/bonnet_latch` |
| 58 ampoule arrière | Coffre et blocs optiques arrière acceptés |

## À vérifier par un humain

| Sujet | Doute |
|---|---|
| 40 q2 contre-visite | Réponse officielle « Oui ». Au contrôle actuel, un défaut partiel pourrait n'être qu'une défaillance mineure |
| 09 q1 photocopie | Réponse officielle « acceptée ». Pour une voiture particulière, l'original serait en principe exigé |
| 53 q2 constat | La note dit « jours ouvrés » : à confirmer |
| 41, 09 assurance | Notes sur la suppression de la vignette et de la carte verte (1er avril 2024) |
| SAIP | Notes : application arrêtée en 2018, FR-Alert |
| 17 éthylotest | Sa détention ne serait plus obligatoire : aucune mention dans le contenu |
| 61 Isofix | La remarque « véhicules neufs depuis 2011 » est reprise telle quelle du PDF |
| 63 pression des pneus | La date du 01/11/2014 est reprise telle quelle du PDF |
| Secours | Réponses officielles de 2018, à comparer aux recommandations actuelles (bilan, PLS) sans les modifier ici |
