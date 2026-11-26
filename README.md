# school_mobile

L'app mobile de **Mes révisions** : Expo (SDK 58), React Native, Expo Router, TypeScript.
Elle parle à la même API que le tableau de bord web (`school_backend`).

## Lancer

```bash
npm install
npx expo start
```

- **Sur un téléphone** : installe Expo Go, puis scanne le QR code affiché.
- **Dans le navigateur** (aperçu de développement) : `npx expo start --web`.

## Joindre l'API depuis un téléphone

Le téléphone ne connaît pas le `localhost` de l'ordinateur. Crée un `.env.local` :

```bash
EXPO_PUBLIC_API_URL=http://<IP de l'ordinateur sur le Wi-Fi>:8010/api/v1
EXPO_PUBLIC_SITE_URL=http://<IP de l'ordinateur sur le Wi-Fi>:3000
```

Et lance l'API pour qu'elle écoute sur le réseau, pas seulement en local :

```bash
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8010
```

## Session

Pas de cookie sur mobile : à la connexion, l'app envoie `X-Client: mobile` et reçoit son jeton
de session dans la réponse. Le jeton vit dans le trousseau chiffré du téléphone
(`expo-secure-store`) et part ensuite en `Authorization: Bearer`.

## Vérifier

```bash
npx tsc --noEmit
npx expo lint
```

## Arborescence

```
src/app/(auth)/     connexion, inscription
src/app/(app)/      les onglets : Réviser, Prof, Mes cours, Moi
src/components/     logo Éclipse, champs, boutons, choix du pays
src/lib/            API, jeton, session, thème, pays
src/types/api.ts    le contrat d'API, repris du front web
```
