/** Une carte de cours — portage de school_front/src/components/carte-cours.tsx. */

import { Image } from "expo-image";
import { router } from "expo-router";
import { FileText } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { BASE } from "@/lib/api";
import { entetes, useJeton } from "@/lib/cours-fichier";
import { routes } from "@/lib/cours-routes";
import { pluriel } from "@/lib/format";
import { LIBELLES_TYPE } from "@/lib/labels";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { Document } from "@/types/api";

import { BadgeEtat } from "./cours-badge";
import { Texte } from "./ui";

export function CarteCours({ document }: { document: Document }) {
  const c = useCouleurs();
  const jeton = useJeton();
  // Tant que le fichier n'est pas lu, il n'y a rien à montrer : inutile d'appeler.
  const pret = document.a_une_miniature && document.ingestion?.statut !== "en_attente";
  const miniature = pret && jeton !== undefined;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={document.titre}
      onPress={() => router.push(routes.cours(document.id))}
      style={({ pressed }) => [
        styles.carte,
        { backgroundColor: c.carte, borderColor: pressed ? c.doux : c.trait, opacity: pressed ? 0.9 : 1 },
      ]}
    >
      <View style={[styles.couverture, { backgroundColor: c.bulle, borderBottomColor: c.trait }]}>
        {/* Le titre reste dessous : sans miniature, ou tant qu'elle charge, il tient lieu de couverture. */}
        <View style={styles.sansMiniature}>
          <FileText size={32} color={c.discret} strokeWidth={1.6} />
          <Texte
            numberOfLines={3}
            style={{ fontFamily: POLICES.titre, fontSize: 14, lineHeight: 18, color: c.doux, textAlign: "center" }}
          >
            {document.titre}
          </Texte>
        </View>
        {miniature && (
          <Image
            source={{ uri: `${BASE}/documents/${document.id}/miniature`, headers: entetes(jeton) }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition="top"
            accessibilityIgnoresInvertColors
          />
        )}
        {document.ingestion && document.ingestion.statut !== "pret" && (
          <View style={styles.hautGauche}>
            <BadgeEtat statut={document.ingestion.statut} progression={document.ingestion.progression} />
          </View>
        )}
        {document.nb_a_revoir > 0 && (
          <View style={[styles.hautDroite, { backgroundColor: c.echec }]}>
            <Text style={styles.aRevoir}>{document.nb_a_revoir} à revoir</Text>
          </View>
        )}
      </View>
      <View style={styles.pied}>
        <Texte numberOfLines={2} style={{ fontFamily: POLICES.gras, fontSize: 14, lineHeight: 18 }}>
          {document.titre}
        </Texte>
        <Texte ton="petit" numberOfLines={1} style={{ fontSize: 12 }}>
          {document.matiere ?? LIBELLES_TYPE[document.type]}
          {document.nb_repondues > 0 && ` · ${pluriel(document.nb_repondues, "réponse")}`}
        </Texte>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carte: { flex: 1, borderWidth: 1, borderRadius: 14, overflow: "hidden" },
  couverture: { aspectRatio: 3 / 4, borderBottomWidth: 1, overflow: "hidden" },
  sansMiniature: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 16 },
  hautGauche: { position: "absolute", left: 8, top: 8 },
  hautDroite: { position: "absolute", right: 8, top: 8, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  aRevoir: { color: "#FFFFFF", fontFamily: POLICES.gras, fontSize: 11, lineHeight: 16 },
  pied: { paddingHorizontal: 12, paddingVertical: 10, gap: 2 },
});
