/**
 * Le jeton de session, dans le trousseau chiffré du téléphone (Keychain sur
 * iPhone, Keystore sur Android).
 *
 * Le navigateur n'a pas de trousseau : l'aperçu web, qui ne sert qu'au
 * développement, se contente du stockage local.
 */

import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const CLE = "session";

export async function lireJeton(): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      return localStorage.getItem(CLE);
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(CLE);
}

export async function ecrireJeton(jeton: string): Promise<void> {
  if (Platform.OS === "web") {
    try {
      localStorage.setItem(CLE, jeton);
    } catch {
      // Stockage bloqué : la session durera le temps de l'onglet.
    }
    return;
  }
  await SecureStore.setItemAsync(CLE, jeton);
}

export async function effacerJeton(): Promise<void> {
  if (Platform.OS === "web") {
    try {
      localStorage.removeItem(CLE);
    } catch {
      // Rien à effacer.
    }
    return;
  }
  await SecureStore.deleteItemAsync(CLE);
}
