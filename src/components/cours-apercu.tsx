/**
 * Le fichier déposé, pour relire le cours — portage d'`ApercuFichier`
 * (school_front/src/app/(app)/documents/[id]/detail.tsx).
 *
 * Une photo s'affiche dans la page. Un PDF n'a pas de lecteur intégré sur
 * téléphone : « Ouvrir en grand » le passe à l'aperçu du système. L'aperçu web
 * garde le cadre du tableau de bord.
 */

import { Image } from "expo-image";
import { createElement, useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";

import { chargerFichier, ouvrirFichier, type FichierLocal } from "@/lib/cours-fichier";
import { useCouleurs } from "@/lib/theme";

import { Chargement, Vide } from "./etats";
import { Bouton } from "./ui";

export function ApercuFichier({ documentId, titre }: { documentId: string; titre: string }) {
  const c = useCouleurs();
  const [fichier, setFichier] = useState<FichierLocal | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "absent">("chargement");
  const [ratio, setRatio] = useState(3 / 4);

  useEffect(() => {
    let actif = true;
    let cree: string | null = null;
    chargerFichier(documentId).then((resultat) => {
      cree = resultat?.uri ?? null;
      if (!actif) {
        if (cree && Platform.OS === "web") URL.revokeObjectURL(cree);
        return;
      }
      setFichier(resultat);
      setEtat(resultat ? "pret" : "absent");
    });
    return () => {
      actif = false;
      if (cree && Platform.OS === "web") URL.revokeObjectURL(cree);
    };
  }, [documentId]);

  if (etat === "chargement") return <Chargement lignes={3} />;
  if (etat === "absent" || !fichier) {
    return (
      <Vide
        titre="Fichier indisponible"
        detail="Ce cours a été déposé d'une façon qui ne permet pas de le relire ici."
      />
    );
  }

  const pdf = fichier.type === "application/pdf";

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", justifyContent: "flex-end" }}>
        <Bouton
          libelle="Ouvrir en grand"
          variante="contour"
          onPress={() => ouvrirFichier(fichier, titre)}
          style={styles.petitBouton}
        />
      </View>
      {pdf ? (
        Platform.OS === "web" ? (
          createElement("iframe", {
            src: fichier.uri,
            title: titre,
            style: {
              width: "100%",
              height: "75vh",
              borderRadius: 14,
              border: `1px solid ${c.trait}`,
              backgroundColor: c.bulle,
            },
          })
        ) : null
      ) : (
        <Image
          source={{ uri: fichier.uri }}
          accessibilityLabel={titre}
          contentFit="contain"
          onLoad={(e) => e.source.width && setRatio(e.source.width / e.source.height)}
          style={[styles.image, { aspectRatio: ratio, borderColor: c.trait }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  petitBouton: { minHeight: 38, borderRadius: 12, paddingHorizontal: 14 },
  image: { width: "100%", borderRadius: 14, borderWidth: 1 },
});
