/**
 * Une valeur, son intitulé, son évolution, et où elle mène quand on la touche —
 * pendant de school_front/src/components/carte-stat.tsx.
 *
 * Sur le web, la flèche n'apparaît qu'au survol ; un écran tactile n'en a pas :
 * elle reste affichée, discrète, sur les cartes qui mènent quelque part.
 */

import { ArrowUpRight } from "lucide-react-native";
import { Pressable, StyleSheet, View } from "react-native";

import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

export function CarteStat({
  intitule,
  valeur,
  detail,
  evolution,
  positif,
  onPress,
}: {
  intitule: string;
  valeur: string;
  detail?: string;
  evolution?: string | null;
  positif?: boolean;
  onPress?: () => void;
}) {
  const c = useCouleurs();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${intitule} : ${valeur}`}
      style={({ pressed }) => [
        styles.carte,
        {
          backgroundColor: c.carte,
          borderColor: pressed ? c.discret : c.trait,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <View style={styles.ligne}>
        <Texte style={[styles.petit, { color: c.discret }]}>{intitule}</Texte>
        {onPress && <ArrowUpRight size={14} color={c.discret} />}
      </View>
      <View style={styles.valeurs}>
        <Texte style={styles.valeur}>{valeur}</Texte>
        {evolution ? (
          <Texte style={[styles.evolution, { color: positif ? c.pret : c.echec }]}>
            {evolution}
          </Texte>
        ) : null}
      </View>
      {detail ? <Texte style={[styles.petit, { color: c.discret }]}>{detail}</Texte> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carte: { flex: 1, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, gap: 4 },
  ligne: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  petit: { fontSize: 12, lineHeight: 16 },
  valeurs: { flexDirection: "row", alignItems: "baseline", gap: 8, flexWrap: "wrap" },
  valeur: {
    fontFamily: POLICES.gras,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  evolution: { fontFamily: POLICES.moyen, fontSize: 12, lineHeight: 16 },
});
