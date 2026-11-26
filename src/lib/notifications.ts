/**
 * Notifications du téléphone — pendant de school_front/src/lib/push.ts.
 *
 * Le téléphone obtient un jeton du service de push d'Expo (qui relaie vers
 * Apple et Google) et le confie à l'API. Le serveur envoie ensuite, aux
 * créneaux du rythme, une notification par question ; la toucher ouvre Réviser.
 */

import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { api } from "./api";

export type EtatPush = "actif" | "inactif" | "bloque" | "non-supporte" | "non-configure";

const CLE_JETON = "jeton_push";
export const ACTION_PLUS_TARD = "plus-tard";
const ACTION_REPONDRE = "repondre";

/** Le projet EAS : sans lui, Expo ne délivre pas de jeton. */
function projetEas(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? null;
}

/**
 * À appeler une fois au lancement : affichage au premier plan, canaux Android
 * et boutons « Répondre » / « Dans 1 h » (ceux du web).
 */
export async function configurer(): Promise<void> {
  if (Platform.OS === "web") return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("questions", {
      name: "Questions",
      importance: AndroidImportance.HIGH,
      lightColor: "#FF5A2C",
    });
    await Notifications.setNotificationChannelAsync("general", {
      name: "Cours et copies",
      importance: AndroidImportance.DEFAULT,
    });
  }
  await Notifications.setNotificationCategoryAsync("question", [
    { identifier: ACTION_REPONDRE, buttonTitle: "Répondre", options: { opensAppToForeground: true } },
    { identifier: ACTION_PLUS_TARD, buttonTitle: "Dans 1 h", options: { opensAppToForeground: true } },
  ]);
}

export async function lireEtat(): Promise<EtatPush> {
  if (Platform.OS === "web" || !Device.isDevice) return "non-supporte";
  if (!projetEas()) return "non-configure";
  const permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) return permission.canAskAgain ? "inactif" : "bloque";
  return (await SecureStore.getItemAsync(CLE_JETON)) ? "actif" : "inactif";
}

export async function activer(): Promise<EtatPush> {
  const permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) return permission.canAskAgain ? "inactif" : "bloque";
  const projectId = projetEas();
  if (!projectId) return "non-configure";
  const { data: jeton } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api.post("/notifications/appareils", {
    jeton,
    plateforme: Platform.OS === "ios" ? "ios" : "android",
    nom: Device.deviceName ?? undefined,
  });
  await SecureStore.setItemAsync(CLE_JETON, jeton);
  return "actif";
}

export async function desactiver(): Promise<void> {
  const jeton = await SecureStore.getItemAsync(CLE_JETON);
  if (jeton) await api.post("/notifications/appareils/oubli", { jeton });
  await SecureStore.deleteItemAsync(CLE_JETON);
}

export async function essayer(): Promise<void> {
  await api.post("/notifications/essai");
}

/** L'adresse web d'une notification, traduite en écran de l'app. */
export function ecranDe(url: string | undefined): string {
  if (!url) return "/";
  const chemin = url.split("?")[0];
  if (chemin.startsWith("/reviser")) return "/reviser";
  if (chemin.startsWith("/documents/")) return chemin.replace("/documents/", "/cours/");
  if (chemin.startsWith("/copies/")) return chemin.replace("/copies/", "/copie/");
  if (chemin.startsWith("/rythme")) return "/rythme";
  return "/";
}
