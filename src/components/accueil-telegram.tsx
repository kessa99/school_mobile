/**
 * Rappel de relier son compte au bot — pendant de
 * school_front/src/components/bandeau-telegram.tsx.
 *
 * Sans liaison, l'élève peut déposer des cours mais ne recevra jamais de
 * question : elles partent dans Telegram. C'est le seul avertissement qui
 * mérite d'occuper le haut de l'accueil.
 *
 * Le web ouvre le lien dans un onglet et répond par un toast ; ici le lien part
 * vers l'application Telegram, et le message passe par une alerte.
 */

import { useState } from "react";
import { Alert, Linking, StyleSheet, View } from "react-native";

import { ErreurApi, api } from "@/lib/api";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { LiaisonTelegram } from "@/types/api";

import { Bouton, Texte } from "./ui";

export function BandeauTelegram() {
  const c = useCouleurs();
  const { utilisateur } = useSession();
  const [ouverture, setOuverture] = useState(false);

  if (!utilisateur || utilisateur.telegram_id !== null) return null;

  async function relier() {
    setOuverture(true);
    try {
      const liaison = await api.post<LiaisonTelegram>("/auth/telegram");
      if (liaison.deja_lie) {
        Alert.alert("Ton compte est déjà relié.");
        return;
      }
      await Linking.openURL(liaison.lien);
    } catch (exception) {
      Alert.alert(
        exception instanceof ErreurApi ? exception.message : "Impossible de préparer la liaison.",
      );
    } finally {
      setOuverture(false);
    }
  }

  return (
    <View
      style={[
        styles.bandeau,
        // border-attention/30 : la couleur d'attention, au tiers.
        { backgroundColor: c.attentionFond, borderColor: `${c.attention}4D` },
      ]}
    >
      <View style={{ gap: 2 }}>
        <Texte style={styles.titre}>Relie ton compte à Telegram</Texte>
        <Texte style={[styles.detail, { color: c.discret }]}>
          Tes questions arrivent dans Telegram. Sans cette étape, tu ne recevras rien.
        </Texte>
      </View>
      <Bouton
        libelle={ouverture ? "Ouverture…" : "Ouvrir le bot"}
        onPress={relier}
        disabled={ouverture}
        style={styles.bouton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bandeau: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  titre: { fontFamily: POLICES.moyen, fontSize: 14, lineHeight: 20 },
  detail: { fontSize: 12, lineHeight: 17 },
  bouton: { minHeight: 40, alignSelf: "flex-start", borderRadius: 12 },
});
