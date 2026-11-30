/**
 * Le thème choisi par l'élève — pendant de school_front/src/components/theme.tsx :
 * clair, nuit, ou comme l'appareil. Le choix est gardé sur le téléphone et
 * imposé à toute l'app par `Appearance.setColorScheme`, que `useColorScheme`
 * (donc `useCouleurs`) suit aussitôt.
 */

import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Appearance, Platform } from "react-native";

export type Theme = "light" | "dark" | "system";

const CLE = "theme";
const abonnes = new Set<(theme: Theme) => void>();
let courant: Theme = "system";

async function lire(): Promise<Theme> {
  try {
    const valeur =
      Platform.OS === "web" ? localStorage.getItem(CLE) : await SecureStore.getItemAsync(CLE);
    return valeur === "light" || valeur === "dark" ? valeur : "system";
  } catch {
    return "system";
  }
}

async function ecrire(theme: Theme): Promise<void> {
  try {
    if (Platform.OS === "web") localStorage.setItem(CLE, theme);
    else await SecureStore.setItemAsync(CLE, theme);
  } catch {
    // Stockage indisponible : le choix vaut pour cette session.
  }
}

function appliquer(theme: Theme) {
  courant = theme;
  Appearance.setColorScheme(theme === "system" ? "unspecified" : theme);
  abonnes.forEach((rappel) => rappel(theme));
}

/** Au lancement : reprend le choix gardé, avant le premier écran. */
export async function restaurerTheme(): Promise<void> {
  appliquer(await lire());
}

export function choisirTheme(theme: Theme): void {
  appliquer(theme);
  void ecrire(theme);
}

export function useTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(courant);
  useEffect(() => {
    abonnes.add(setTheme);
    return () => {
      abonnes.delete(setTheme);
    };
  }, []);
  return theme;
}
