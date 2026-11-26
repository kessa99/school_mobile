/**
 * La matière — portage de school_front/src/components/champ-matiere.tsx.
 *
 * Une liste à dérouler, et la saisie libre quand elle n'y est pas. Les
 * matières déjà utilisées par l'élève passent en tête : il les retrouve sans
 * les retaper, écrites de la même façon d'un cours à l'autre.
 */

import { Check, ChevronDown } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from "react-native";

import { MATIERES } from "@/lib/labels";
import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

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
  const champ = useRef<TextInputInstance>(null);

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
    champ.current?.blur();
  }

  return (
    <View style={{ gap: 6 }}>
      <Texte ton="fort" style={{ fontSize: 14 }}>
        {libelle}
      </Texte>
      <View style={[styles.champ, { backgroundColor: c.carte, borderColor: ouvert ? c.doux : c.trait }]}>
        <TextInput
          ref={champ}
          accessibilityLabel={libelle}
          value={valeur}
          maxLength={100}
          autoComplete="off"
          autoCorrect={false}
          placeholder="Choisis ou écris une matière"
          placeholderTextColor={c.discret}
          style={[styles.saisie, { color: c.encre }]}
          onFocus={() => setOuvert(true)}
          onBlur={() => setOuvert(false)}
          onChangeText={(texte) => {
            onChange(texte);
            setOuvert(true);
          }}
          onSubmitEditing={() => options[0] && choisir(options[0])}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voir les matières"
          hitSlop={8}
          onPress={() => {
            if (ouvert) {
              setOuvert(false);
              champ.current?.blur();
            } else {
              setOuvert(true);
              champ.current?.focus();
            }
          }}
          style={styles.chevron}
        >
          <ChevronDown size={16} color={c.discret} />
        </Pressable>
      </View>

      {ouvert && (options.length > 0 || saisieNouvelle) && (
        <View style={[styles.liste, { backgroundColor: c.carte, borderColor: c.trait }]}>
          <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 4 }}>
            {options.map((matiere) => (
              <Pressable
                key={matiere}
                accessibilityRole="button"
                accessibilityState={{ selected: matiere === valeur }}
                onPress={() => choisir(matiere)}
                style={({ pressed }) => [styles.option, pressed && { backgroundColor: c.bulle }]}
              >
                <Texte style={{ fontSize: 14, flex: 1 }}>{matiere}</Texte>
                {matiere === valeur && <Check size={14} color={c.encre} />}
              </Pressable>
            ))}
            {saisieNouvelle && (
              <Pressable
                accessibilityRole="button"
                onPress={() => choisir(valeur.trim())}
                style={({ pressed }) => [styles.option, pressed && { backgroundColor: c.bulle }]}
              >
                <Texte ton="doux" style={{ fontSize: 14 }}>
                  Utiliser «{" "}
                  <Texte style={{ fontSize: 14, fontFamily: POLICES.texte }}>{valeur.trim()}</Texte> »
                </Texte>
              </Pressable>
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  champ: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 14, minHeight: 52 },
  saisie: { flex: 1, paddingHorizontal: 14, fontSize: 16, fontFamily: POLICES.texte, minHeight: 50 },
  chevron: { width: 40, alignSelf: "stretch", alignItems: "center", justifyContent: "center" },
  liste: { maxHeight: 240, borderWidth: 1, borderRadius: 12, overflow: "hidden" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
});
