import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCouleurs } from "@/lib/theme";

import { Eclat } from "./eclat";
import { Texte } from "./ui";

/** Un écran d'onglet : la zone sûre, le logo et le titre en haut. */
export function Ecran({
  titre,
  children,
  droite,
}: {
  titre: string;
  children: React.ReactNode;
  droite?: React.ReactNode;
}) {
  const c = useCouleurs();
  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.fond }}>
      <View style={styles.entete}>
        <Eclat taille={28} />
        <Texte ton="titre" style={{ flex: 1, fontSize: 24 }}>
          {titre}
        </Texte>
        {droite}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </SafeAreaView>
  );
}

/** Un écran pas encore construit : on le dit, plutôt qu'un écran vide. */
export function Bientot({ detail }: { detail: string }) {
  return (
    <View style={styles.bientot}>
      <Texte ton="fort">Bientôt ici</Texte>
      <Texte ton="doux" style={{ textAlign: "center" }}>
        {detail}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  entete: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 },
  bientot: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6, padding: 32 },
});
