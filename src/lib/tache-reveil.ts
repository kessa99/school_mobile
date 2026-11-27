/**
 * La tâche de fond qui reçoit les questions silencieuses du serveur et les
 * affiche par-dessus l'app en cours (Android). Elle doit être définie au chargement du
 * bundle, avant tout écran : expo-task-manager peut lancer le JavaScript sans
 * interface, app fermée, juste pour elle.
 */

import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { afficher, reveilDisponible, type DonneesReveil } from "@reveil";

import { BASE } from "./api";
import { lireJeton } from "./jeton";

export const TACHE_REVEIL = "reveil-des-questions";

type Charge = { data?: { dataString?: string; [cle: string]: unknown } };

function lireDonnees(charge: Charge): (DonneesReveil & { reveil?: boolean }) | null {
  const brut = charge.data ?? {};
  try {
    const donnees = typeof brut.dataString === "string" ? JSON.parse(brut.dataString) : brut;
    return donnees && typeof donnees === "object" ? donnees : null;
  } catch {
    return null;
  }
}

if (Platform.OS === "android" && reveilDisponible) {
  TaskManager.defineTask<Charge>(TACHE_REVEIL, async ({ data }) => {
    // Une réponse à une notification (bouton touché) n'est pas un réveil.
    if (!data || "actionIdentifier" in data) return;
    const donnees = lireDonnees(data);
    if (!donnees?.reveil || !donnees.flashcard_id) return;
    // La fenêtre répond elle-même à l'API : elle a besoin de la session.
    const jeton = await lireJeton();
    if (jeton) afficher(donnees, jeton, BASE);
  });
}

/** À appeler une fois l'app lancée : sans enregistrement, la tâche ne reçoit rien. */
export async function enregistrerTacheReveil(): Promise<void> {
  if (Platform.OS !== "android" || !reveilDisponible) return;
  await Notifications.registerTaskAsync(TACHE_REVEIL);
}
