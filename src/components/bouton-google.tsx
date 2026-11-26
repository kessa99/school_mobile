/**
 * « Continuer avec Google » — pendant de school_front/src/components/bouton-google.tsx.
 *
 * Google rend un jeton d'identité signé ; c'est le serveur qui le vérifie
 * (POST /auth/google). Chaque plateforme a son identifiant client, à créer
 * dans Google Cloud et à déclarer côté serveur (GOOGLE_CLIENT_IDS_MOBILE).
 */

import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { ErreurApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

WebBrowser.maybeCompleteAuthSession();

const IDENTIFIANTS = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
};

/** Vrai quand la connexion Google est configurée pour cette plateforme. */
export const GOOGLE_CONFIGURE = Boolean(
  Platform.select({
    ios: IDENTIFIANTS.iosClientId,
    android: IDENTIFIANTS.androidClientId,
    default: IDENTIFIANTS.webClientId,
  }),
);

export function BoutonGoogle({ onErreur }: { onErreur?: (message: string) => void }) {
  const c = useCouleurs();
  const { connecterGoogle } = useSession();
  const [requete, reponse, demander] = Google.useIdTokenAuthRequest(IDENTIFIANTS);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    if (reponse?.type !== "success") return;
    const credential = reponse.params.id_token;
    if (!credential) return;
    connecterGoogle(credential).catch((exception) => {
      setEnvoi(false);
      onErreur?.(
        exception instanceof ErreurApi ? exception.message : "La connexion Google a échoué.",
      );
    });
    // La réponse ne sert qu'une fois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reponse]);

  return (
    <Pressable
      accessibilityRole="button"
      disabled={!requete || envoi}
      onPress={() => {
        setEnvoi(true);
        demander().then((r) => r.type !== "success" && setEnvoi(false));
      }}
      style={({ pressed }) => [
        styles.bouton,
        { backgroundColor: c.carte, borderColor: c.trait, opacity: !requete || envoi ? 0.6 : pressed ? 0.85 : 1 },
      ]}
    >
      <Svg width={18} height={18} viewBox="0 0 48 48">
        <Path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <Path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <Path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <Path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </Svg>
      <Texte style={{ fontFamily: POLICES.moyen, fontSize: 15 }}>Continuer avec Google</Texte>
    </Pressable>
  );
}

/** Le séparateur du web, entre Google et le formulaire. */
export function SeparateurEmail() {
  const c = useCouleurs();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ height: 1, flex: 1, backgroundColor: c.trait }} />
      <Texte ton="petit" style={{ fontSize: 11, letterSpacing: 1.5, textTransform: "uppercase" }}>
        ou par e-mail
      </Texte>
      <View style={{ height: 1, flex: 1, backgroundColor: c.trait }} />
    </View>
  );
}

const styles = StyleSheet.create({
  bouton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
  },
});
