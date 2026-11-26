/**
 * La matière : une liste à dérouler, et la saisie libre quand elle n'y est pas —
 * portage de school_front/src/components/champ-matiere.tsx.
 *
 * Sur mobile, la liste s'ouvre sous le champ quand il prend la main ; il n'y a
 * ni flèches du clavier ni survol à reprendre.
 */

import { Check } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { MATIERES } from "@/lib/labels";
import { useCouleurs } from "@/lib/theme";

import { Champ, Texte } from "./ui";

function simplifier(texte: string): string {
  return texte.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

export function ChampMatiere({
  libelle,
  valeur,
  onChange,
  dejaUtilisees = [],
}: {
  libelle: string;
  valeur: string;
  onChange: (valeur: string) => void;
  dejaUtilisees?: string[];
}) {
  const c = useCouleurs();
  const [ouvert, setOuvert] = useState(false);

  const options = useMemo(() => {
    const toutes = [...new Set([...dejaUtilisees, ...MATIERES])];
    const recherche = simplifier(valeur);
    return recherche ? toutes.filter((m) => simplifier(m).includes(recherche)) : toutes;
  }, [dejaUtilisees, valeur]);

  const saisieNouvelle =
    valeur.trim() !== "" && !options.some((m) => simplifier(m) === simplifier(valeur));

  function choisir(matiere: string) {
    onChange(matiere);
    setOuvert(false);
  }

  return (
    <View style={{ gap: 6 }}>
      <Champ
        libelle={libelle}
        value={valeur}
        maxLength={100}
        autoComplete="off"
        autoCorrect={false}
        placeholder="Choisis ou écris une matière"
        onFocus={() => setOuvert(true)}
        onBlur={() => setOuvert(false)}
        onChangeText={(texte) => {
          onChange(texte);
          setOuvert(true);
        }}
      />
      {ouvert && (options.length > 0 || saisieNouvelle) && (
        <ScrollView
          accessibilityRole="list"
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={[styles.liste, { backgroundColor: c.carte, borderColor: c.trait }]}
          contentContainerStyle={{ padding: 4 }}
        >
          {options.map((matiere) => (
            <Pressable
              key={matiere}
              accessibilityRole="button"
              accessibilityState={{ selected: matiere === valeur }}
              onPress={() => choisir(matiere)}
              style={({ pressed }) => [styles.ligne, pressed && { backgroundColor: c.bulle }]}
            >
              <Texte style={{ flex: 1, fontSize: 15 }}>{matiere}</Texte>
              {matiere === valeur && <Check size={16} color={c.encre} />}
            </Pressable>
          ))}
          {saisieNouvelle && (
            <Pressable
              accessibilityRole="button"
              onPress={() => choisir(valeur.trim())}
              style={({ pressed }) => [styles.ligne, pressed && { backgroundColor: c.bulle }]}
            >
              <Texte ton="doux" style={{ fontSize: 15 }}>
                Utiliser « <Texte style={{ fontSize: 15 }}>{valeur.trim()}</Texte> »
              </Texte>
            </Pressable>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  liste: { borderWidth: 1, borderRadius: 12, maxHeight: 240 },
  ligne: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
});
