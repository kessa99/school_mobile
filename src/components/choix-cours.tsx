import { Check, ChevronDown, X } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

export interface Option {
  valeur: string;
  libelle: string;
}

/** Le choix du cours, en pastille au centre de l'en-tête (comme sur le web). */
export function ChoixCours({
  options,
  valeur,
  onChange,
  titre = "Quel cours ?",
}: {
  options: Option[];
  valeur: string;
  onChange: (valeur: string) => void;
  titre?: string;
}) {
  const c = useCouleurs();
  const [ouvert, setOuvert] = useState(false);
  const choisi = options.find((o) => o.valeur === valeur);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Cours : ${choisi?.libelle ?? ""}`}
        onPress={() => setOuvert(true)}
        style={[styles.pastille, { backgroundColor: c.eclatFond }]}
      >
        <Texte numberOfLines={1} style={{ fontFamily: POLICES.gras, fontSize: 14, flexShrink: 1 }}>
          {choisi?.libelle}
        </Texte>
        <ChevronDown size={16} color={c.encre} />
      </Pressable>

      <Modal
        visible={ouvert}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOuvert(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
          <View style={styles.entete}>
            <Texte ton="fort" style={{ fontSize: 18 }}>
              {titre}
            </Texte>
            <Pressable onPress={() => setOuvert(false)} accessibilityLabel="Fermer" hitSlop={10}>
              <X size={22} color={c.encre} />
            </Pressable>
          </View>
          <FlatList
            data={options}
            keyExtractor={(o) => o.valeur}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange(item.valeur);
                  setOuvert(false);
                }}
                style={({ pressed }) => [styles.ligne, pressed && { backgroundColor: c.bulle }]}
              >
                <Texte style={{ flex: 1 }}>{item.libelle}</Texte>
                {item.valeur === valeur && <Check size={18} color={c.eclat} />}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pastille: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    maxWidth: 240,
    paddingHorizontal: 16,
    borderRadius: 999,
  },
  entete: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  ligne: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: 20 },
});
