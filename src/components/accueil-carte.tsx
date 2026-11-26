/**
 * La carte de l'accueil : pendant de Card / CardHeader / CardTitle du web
 * (school_front/src/components/ui/card.tsx), réduite à ce que l'accueil utilise.
 */

import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

export function Carte({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useCouleurs();
  return (
    <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }, style]}>
      {children}
    </View>
  );
}

/** Le titre d'une carte, et son action à droite (« Tout voir », la période…). */
export function EnteteCarte({ titre, action }: { titre: string; action?: React.ReactNode }) {
  return (
    <View style={styles.entete}>
      <Texte style={styles.titre}>{titre}</Texte>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 16, padding: 16, gap: 12 },
  entete: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  titre: { fontFamily: POLICES.gras, fontSize: 16, lineHeight: 22 },
});
