/**
 * Une notification touchée : « Dans 1 h » repousse la question (comme sur le
 * web), tout le reste ouvre l'écran qu'elle annonce. Le hook rattrape aussi la
 * notification qui a lancé l'app. Version web vide : reponses-notifications.web.ts.
 */

import * as Notifications from "expo-notifications";
import { router, type Href } from "expo-router";
import { useEffect } from "react";

import { api } from "./api";
import { ACTION_PLUS_TARD, ecranDe } from "./notifications";

export function useReponsesNotifications(actif: boolean) {
  const reponse = Notifications.useLastNotificationResponse();

  useEffect(() => {
    if (!actif || !reponse) return;
    const donnees = reponse.notification.request.content.data as { url?: string } | undefined;
    if (reponse.actionIdentifier === ACTION_PLUS_TARD) {
      api.post("/notifications/plus-tard").catch(() => undefined);
    } else {
      router.navigate(ecranDe(donnees?.url) as Href);
    }
    Notifications.clearLastNotificationResponse();
  }, [actif, reponse]);
}
