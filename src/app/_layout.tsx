import { BricolageGrotesque_800ExtraBold } from "@expo-google-fonts/bricolage-grotesque";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";

import { configurer as configurerNotifications } from "@/lib/notifications";
import { enregistrerTacheReveil } from "@/lib/tache-reveil";
import { KeyboardProvider } from "react-native-keyboard-controller";

import { restaurerTheme } from "@/lib/apparence";
import { FournisseurSession, useSession } from "@/lib/session";
import { COULEURS } from "@/lib/theme";

SplashScreen.preventAutoHideAsync();
// Le thème choisi (clair, nuit, ou comme l'appareil), avant le premier écran.
restaurerTheme().catch(() => undefined);
// Canaux Android, boutons « Répondre » / « Dans 1 h », affichage au premier plan.
configurerNotifications().catch(() => undefined);
// Android : les questions silencieuses du serveur deviennent un réveil.
enregistrerTacheReveil().catch(() => undefined);

export default function Racine() {
  const sombre = useColorScheme() === "dark";
  const c = sombre ? COULEURS.sombre : COULEURS.clair;
  const base = sombre ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          background: c.fond,
          card: c.fond,
          text: c.encre,
          border: c.trait,
          primary: c.eclat,
        },
      }}
    >
      <KeyboardProvider>
        <FournisseurSession>
          <Navigation />
        </FournisseurSession>
      </KeyboardProvider>
      <StatusBar style={sombre ? "light" : "dark"} />
    </ThemeProvider>
  );
}

/** L'écran de lancement reste tant que les polices et la session ne sont pas prêtes. */
function Navigation() {
  const { etat } = useSession();
  const [polices] = useFonts({
    BricolageGrotesque_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const pret = polices && etat !== "chargement";

  useEffect(() => {
    if (pret) SplashScreen.hideAsync();
  }, [pret]);

  if (!pret) return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(app)" />
      <Stack.Screen name="(auth)" />
    </Stack>
  );
}
