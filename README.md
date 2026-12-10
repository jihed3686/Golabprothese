# Cap Mer — navigation vers un point en mer (Expo / React Native)

Appli mobile pour rejoindre un point précis (mouillage, spot de pêche, épave, zone de plongée).

## Fonctionnalités → technique marine correspondante

| Écran | Ce que fait l'appli |
|---|---|
| **Points** | Saisie de coordonnées en DD / DDM / DMS avec validation (N/S, E/W/O, plages, minutes < 60) et aperçu converti ; enregistrement de points, « Ma position » (spot trouvé au sondeur). |
| **Naviguer** | Distance, relèvement, COG, SOG, ETA, écart de route (XTE, côté tribord/bâbord), flèche de virage, alerte d'approche (< 0,25 NM : réduire l'allure) et d'arrivée (< 30 m), alerte perte de signal GPS, écran maintenu allumé. |
| **Secours** | Dernière position connue, navigation à l'estime (cap × vitesse × temps), rappel VHF 16 / CROSS. |

Calculs purs et testés dans `src/nav/` : haversine, relèvement, point d'arrivée, cross-track, ETA, `courseToSteer` (cap à tenir avec courant, prêt pour une future UI), conversions NM/nœuds, variation magnétique.

## Lancer

```bash
npm install
npx expo start      # puis scanner le QR avec Expo Go, ou: npm run android / ios
npm test            # tests unitaires (vitest)
npm run typecheck
```

## Limites (à lire avant de naviguer)

- **Aide à la navigation uniquement.** Ne remplace ni la carte officielle, ni le compas, ni la VHF. Gardez toujours un œil dehors.
- Pas encore de **cartes marines** (sondes, dangers) : l'appli ne sait pas si la route croise un haut-fond. Prochaine étape : MapLibre/`react-native-maps` + cartes hors ligne (SHOM, Navionics/OpenSeaMap).
- GPS du téléphone : quelques mètres de précision ; pas de suivi en arrière-plan (écran allumé requis).
- Ne pas dépendre d'un écran tactile exposé aux embruns : pochette étanche, support, batterie/chargeur 12 V.

## Mises à jour sur Android (sans passer par le site GitHub)

Chaque build crée une *Release* GitHub contenant l'APK. Avec [Obtainium](https://github.com/ImranR98/Obtainium) (open source) :
1. Installez Obtainium, puis « Ajouter une appli » et collez l'adresse du dépôt.
2. À chaque nouvelle version, touchez « Mettre à jour ».

Dépôt privé : Obtainium demande un jeton d'accès GitHub (lecture seule du dépôt). L'APK est signé avec la clé de debug standard d'Expo : usage personnel uniquement.

## Mise à jour depuis l'appli (Android)

Onglet **Points** → carte « Mise à jour de l'appli » (et bannière verte en haut quand une version est disponible). L'appli lit la dernière Release GitHub (dépôt public), télécharge l'APK et ouvre l'installeur Android. Au premier usage, Android demande d'autoriser « Installer des applis inconnues » pour Cap Mer. Cette fonction n'existe qu'à partir du build qui l'inclut : la première fois, il faut installer cet APK à la main.
