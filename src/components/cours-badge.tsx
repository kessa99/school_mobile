/** L'état du traitement — pendant de school_front/src/components/badge-etat.tsx. */

import { StyleSheet, Text, useColorScheme, View } from "react-native";

import { ETATS_INGESTION } from "@/lib/labels";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { StatutIngestion } from "@/types/api";

/** Le bleu « cours » du web (globals.css), absent du thème mobile. */
const COURS = {
  clair: { texte: "#2B5CE6", fond: "#EAEFFD" },
  sombre: { texte: "#7CA0FF", fond: "#14203F" },
};

export function BadgeEtat({
  statut,
  progression,
}: {
  statut: StatutIngestion;
  progression?: number;
}) {
  const c = useCouleurs();
  const sombre = useColorScheme() === "dark";
  const etat = ETATS_INGESTION[statut];
  const avecProgression = progression !== undefined && statut !== "pret" && statut !== "erreur";
  const ton =
    etat.ton === "pret"
      ? { texte: c.pret, fond: c.pretFond }
      : etat.ton === "echec"
        ? { texte: c.echec, fond: c.echecFond }
        : sombre
          ? COURS.sombre
          : COURS.clair;

  return (
    <View style={[styles.badge, { backgroundColor: ton.fond }]}>
      <View style={[styles.point, { backgroundColor: ton.texte }]} />
      <Text style={[styles.texte, { color: ton.texte }]}>
        {etat.libelle}
        {avecProgression ? ` ${progression} %` : ""}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  point: { width: 4, height: 4, borderRadius: 2 },
  texte: { fontFamily: POLICES.moyen, fontSize: 11, lineHeight: 16 },
});
