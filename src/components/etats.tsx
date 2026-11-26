/** Chargement, erreur, vide — pendant de school_front/src/components/etats.tsx. */

import { ActivityIndicator, View } from "react-native";

import { useCouleurs } from "@/lib/theme";

import { Bouton, Texte } from "./ui";

export function Chargement({ lignes = 3 }: { lignes?: number }) {
  const c = useCouleurs();
  return (
    <View accessibilityLabel="Chargement" style={{ gap: 10 }}>
      {Array.from({ length: lignes }, (_, index) => (
        <View key={index} style={{ height: 64, borderRadius: 14, backgroundColor: c.bulle }} />
      ))}
      <ActivityIndicator color={c.eclat} style={{ marginTop: 4 }} />
    </View>
  );
}

export function Erreur({ message, onReessayer }: { message: string; onReessayer?: () => void }) {
  const c = useCouleurs();
  return (
    <View
      style={{
        borderWidth: 1,
        borderColor: c.echec,
        backgroundColor: c.echecFond,
        borderRadius: 12,
        padding: 16,
        gap: 12,
      }}
    >
      <Texte style={{ color: c.echec, fontSize: 14 }}>{message}</Texte>
      {onReessayer && <Bouton libelle="Réessayer" variante="contour" onPress={onReessayer} />}
    </View>
  );
}

export function Vide({
  titre,
  detail,
  action,
}: {
  titre: string;
  detail: string;
  action?: React.ReactNode;
}) {
  const c = useCouleurs();
  return (
    <View
      style={{
        borderWidth: 1,
        borderStyle: "dashed",
        borderColor: c.trait,
        borderRadius: 12,
        padding: 28,
        alignItems: "center",
        gap: 8,
      }}
    >
      <Texte style={{ fontSize: 14, fontWeight: "600" }}>{titre}</Texte>
      <Texte ton="doux" style={{ fontSize: 14, textAlign: "center", maxWidth: 320 }}>
        {detail}
      </Texte>
      {action ? <View style={{ paddingTop: 4 }}>{action}</View> : null}
    </View>
  );
}
