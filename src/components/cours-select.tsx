/** Une liste à choix unique, en champ : le pendant mobile du `Select` du web. */

import { Check, ChevronDown, X } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

export function ChampChoix<T extends string>({
  libelle,
  valeur,
  options,
  onChange,
}: {
  libelle: string;
  valeur: T;
  options: { valeur: T; libelle: string }[];
  onChange: (valeur: T) => void;
}) {
  const c = useCouleurs();
  const [ouvert, setOuvert] = useState(false);
  const choisi = options.find((o) => o.valeur === valeur);

  return (
    <View style={{ gap: 6 }}>
      <Texte ton="fort" style={{ fontSize: 14 }}>
        {libelle}
      </Texte>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${libelle} : ${choisi?.libelle ?? ""}`}
        onPress={() => setOuvert(true)}
        style={[styles.champ, { backgroundColor: c.carte, borderColor: c.trait }]}
      >
        <Texte style={{ flex: 1 }}>{choisi?.libelle}</Texte>
        <ChevronDown size={16} color={c.discret} />
      </Pressable>

      <Modal
        visible={ouvert}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOuvert(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
          <View style={styles.entete}>
            <Texte ton="fort" style={{ fontSize: 18, fontFamily: POLICES.gras }}>
              {libelle}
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
    </View>
  );
}

const styles = StyleSheet.create({
  champ: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 52,
    paddingHorizontal: 14,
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
