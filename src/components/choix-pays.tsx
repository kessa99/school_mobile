import { Check, ChevronDown, Search, X } from "lucide-react-native";
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { drapeau, nomDuPays, PAYS } from "@/lib/pays";
import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

/** Sans accents ni casse : « cote » retrouve « Côte d’Ivoire ». */
function plier(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function ChoixPays({
  valeur,
  onChange,
  erreur,
}: {
  valeur: string | null;
  onChange: (code: string) => void;
  erreur?: string | null;
}) {
  const c = useCouleurs();
  const [ouvert, setOuvert] = useState(false);
  const [recherche, setRecherche] = useState("");

  const liste = useMemo(() => {
    const cle = plier(recherche.trim());
    return cle ? PAYS.filter((p) => plier(p.nom).includes(cle)) : PAYS;
  }, [recherche]);

  return (
    <View style={{ gap: 6 }}>
      <Texte ton="fort" style={{ fontSize: 14 }}>
        Pays
      </Texte>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={valeur ? `Pays : ${nomDuPays(valeur)}` : "Choisir ton pays"}
        onPress={() => setOuvert(true)}
        style={[styles.declencheur, { backgroundColor: c.carte, borderColor: erreur ? c.echec : c.trait }]}
      >
        <Texte style={{ flex: 1, color: valeur ? c.encre : c.discret }}>
          {valeur ? `${drapeau(valeur)}  ${nomDuPays(valeur)}` : "Choisis ton pays"}
        </Texte>
        <ChevronDown size={18} color={c.doux} />
      </Pressable>
      {erreur ? (
        <Texte ton="petit" style={{ color: c.echec }}>
          {erreur}
        </Texte>
      ) : null}

      <Modal visible={ouvert} animationType="slide" onRequestClose={() => setOuvert(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
          <View style={styles.entete}>
            <Texte ton="fort" style={{ fontSize: 18 }}>
              Ton pays
            </Texte>
            <Pressable onPress={() => setOuvert(false)} accessibilityLabel="Fermer" hitSlop={10}>
              <X size={22} color={c.encre} />
            </Pressable>
          </View>
          <View style={[styles.recherche, { backgroundColor: c.carte, borderColor: c.trait }]}>
            <Search size={18} color={c.doux} />
            <TextInput
              value={recherche}
              onChangeText={setRecherche}
              placeholder="Rechercher"
              placeholderTextColor={c.discret}
              autoFocus
              style={{ flex: 1, fontSize: 16, fontFamily: POLICES.texte, color: c.encre }}
            />
          </View>
          <FlatList
            data={liste}
            keyExtractor={(p) => p.code}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  onChange(item.code);
                  setOuvert(false);
                  setRecherche("");
                }}
                style={({ pressed }) => [styles.ligne, pressed && { backgroundColor: c.bulle }]}
              >
                <Texte style={{ flex: 1 }}>
                  {drapeau(item.code)}  {item.nom}
                </Texte>
                {item.code === valeur && <Check size={18} color={c.eclat} />}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  declencheur: {
    flexDirection: "row",
    alignItems: "center",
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
  recherche: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  ligne: { flexDirection: "row", alignItems: "center", minHeight: 50, paddingHorizontal: 20 },
});
