# Build de l'app iOS et Android

Toutes les commandes se lancent depuis le dossier `frontend/`.

```bash
cd frontend
npm install
```

L'app mobile appelle l'API définie par `EXPO_PUBLIC_API_URL`. Sans cette variable, elle utilise `http://localhost:3000/api`, qui ne répond pas depuis un téléphone. Pour viser l'API en ligne :

```bash
export EXPO_PUBLIC_API_URL=https://api.theseat.tech/api
```

Pour une API qui tourne sur ton ordinateur, utilise son adresse sur le réseau local, par exemple `http://192.168.1.20:3000/api`.

> **Expo Go ne suffit pas pour la connexion GitHub, Google ou Microsoft.** Le retour dans l'app passe par l'adresse `seats://connexion-externe`, que seul un vrai build de l'app connaît. Utilise un des builds ci-dessous. Après un changement de `app.json` (scheme, icône, nom…), il faut refaire le build.

## Option 1 : build dans le cloud avec EAS (recommandé)

Pas besoin de Xcode ni d'Android Studio. Il faut un compte Expo (membre du projet `ramolose`).

```bash
npm install -g eas-cli
eas login
```

### Android (fichier APK à installer sur le téléphone)

```bash
eas build --platform android --profile preview
```

À la fin, EAS donne un lien et un QR code pour télécharger l'APK. L'ouvrir sur le téléphone Android pour l'installer.

### iOS (iPhone)

Il faut un compte Apple Developer payant. Chaque iPhone de test doit d'abord être enregistré une fois :

```bash
eas device:create          # donne un lien à ouvrir sur l'iPhone pour l'enregistrer
eas build --platform ios --profile preview
```

À la fin, ouvrir le lien du build sur l'iPhone pour installer l'app. Sur iOS 16 et plus, activer le **mode développeur** si iOS le demande (Réglages > Confidentialité et sécurité > Mode développeur).

Le profil `preview` (voir `eas.json`) fixe déjà `EXPO_PUBLIC_API_URL` sur l'API en ligne.

## Option 2 : build sur ton ordinateur

### Android

Il faut [Android Studio](https://developer.android.com/studio) (avec un émulateur, ou un téléphone branché en USB avec le débogage USB activé).

```bash
npx expo run:android
```

### iOS

Il faut un Mac avec Xcode (et CocoaPods : `sudo gem install cocoapods` s'il manque).

```bash
npx expo run:ios                 # simulateur iOS
npx expo run:ios --device        # iPhone branché en USB
```

Pour un iPhone réel, Xcode doit connaître ton compte Apple (Xcode > Settings > Accounts) pour signer l'app.

Ces commandes génèrent les dossiers `ios/` et `android/`, puis lancent l'app. Après un changement de `app.json` ou l'ajout d'un module natif, les régénérer :

```bash
npx expo prebuild --clean
```

## Vérifier la connexion GitHub sur mobile

1. Dans l'app, toucher **Continuer avec GitHub**.
2. Une fenêtre de connexion s'ouvre par-dessus l'app (et non dans Safari ou Chrome).
3. Une fois connecté sur GitHub, la fenêtre se ferme toute seule et l'app affiche les événements.

Si la fenêtre ne se ferme pas, vérifier que le backend utilisé a bien été redéployé avec le retour mobile, et que `APP_SCHEME` du backend (défaut : `seats`) correspond au `scheme` de `app.json`.
