/**
 * Le dépôt d'un fichier — portage de school_front/src/components/zone-depot.tsx.
 *
 * Le web glisse ou clique ; ici, la zone touchée propose la caméra, la
 * galerie ou les fichiers du téléphone, aux mêmes formats.
 */

import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { Camera, FileText, ImageIcon, Images, UploadCloud, X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Platform, Pressable, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { taille } from "@/lib/format";
import type { Piece } from "@/lib/piece";
import { POLICES, useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

/** Une image du sélecteur, sous la forme que l'envoi attend. */
function depuisImage(asset: ImagePicker.ImagePickerAsset): Piece {
  const type = asset.mimeType ?? "image/jpeg";
  return {
    uri: asset.uri,
    nom: asset.fileName ?? `photo.${type.split("/")[1] ?? "jpg"}`,
    type,
    taille: asset.fileSize,
    fichier: asset.file,
  };
}

async function prendrePhoto(): Promise<Piece | null> {
  if (Platform.OS !== "web") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;
  }
  const resultat = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 });
  return resultat.canceled ? null : depuisImage(resultat.assets[0]);
}

async function choisirPhoto(): Promise<Piece | null> {
  const resultat = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
  return resultat.canceled ? null : depuisImage(resultat.assets[0]);
}

async function choisirFichier(formats: string[]): Promise<Piece | null> {
  const resultat = await DocumentPicker.getDocumentAsync({ type: formats, copyToCacheDirectory: true });
  if (resultat.canceled) return null;
  const asset = resultat.assets[0];
  return {
    uri: asset.uri,
    nom: asset.name,
    type: asset.mimeType ?? "application/pdf",
    taille: asset.size,
    fichier: asset.file,
  };
}

export function ZoneDepot({
  fichier,
  onChange,
  formats,
  maxMo,
  aide,
  invite = "Touche ici pour choisir ton cours",
}: {
  fichier: Piece | null;
  onChange: (fichier: Piece | null) => void;
  /** Types MIME acceptés par le sélecteur de fichiers. */
  formats: string[];
  maxMo: number;
  aide: string;
  invite?: string;
}) {
  const c = useCouleurs();
  const [menu, setMenu] = useState(false);
  const trop_lourd = fichier !== null && (fichier.taille ?? 0) > maxMo * 1024 * 1024;

  async function choisir(source: () => Promise<Piece | null>) {
    setMenu(false);
    const choisi = await source();
    if (choisi) onChange(choisi);
  }

  if (fichier) {
    const Icone = fichier.type.startsWith("image/") ? ImageIcon : FileText;
    return (
      <View
        style={[
          styles.choisi,
          trop_lourd
            ? { borderColor: c.echec, backgroundColor: c.echecFond }
            : { borderColor: c.trait, backgroundColor: c.bulle },
        ]}
      >
        <View style={[styles.icone, { backgroundColor: c.fond }]}>
          <Icone size={20} color={c.discret} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Texte numberOfLines={1} style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>
            {fichier.nom}
          </Texte>
          {fichier.taille !== undefined && (
            <Texte ton="petit" style={{ fontSize: 12, color: trop_lourd ? c.echec : c.discret }}>
              {taille(fichier.taille)}
              {trop_lourd && ` : au-delà de ${maxMo} Mo`}
            </Texte>
          )}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retirer le fichier"
          hitSlop={10}
          onPress={() => onChange(null)}
          style={styles.retirer}
        >
          <X size={16} color={c.encre} />
        </Pressable>
      </View>
    );
  }

  const elements = [
    { libelle: "Prendre une photo", icone: Camera, action: prendrePhoto },
    { libelle: "Choisir une photo", icone: Images, action: choisirPhoto },
    { libelle: "Importer un fichier", icone: FileText, action: () => choisirFichier(formats) },
  ];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={invite}
        onPress={() => setMenu(true)}
        style={({ pressed }) => [
          styles.zone,
          { borderColor: pressed ? c.doux : c.trait, backgroundColor: pressed ? c.bulle : "transparent" },
        ]}
      >
        <View style={[styles.rond, { backgroundColor: c.bulle }]}>
          <UploadCloud size={24} color={c.discret} />
        </View>
        <View style={{ gap: 4, alignItems: "center" }}>
          <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14, textAlign: "center" }}>{invite}</Texte>
          <Texte ton="petit" style={{ fontSize: 12, textAlign: "center" }}>
            {aide}
          </Texte>
        </View>
      </Pressable>

      <Modal transparent visible={menu} animationType="fade" onRequestClose={() => setMenu(false)}>
        <Pressable style={styles.voile} onPress={() => setMenu(false)} accessibilityLabel="Fermer">
          <SafeAreaView edges={["bottom"]} style={{ width: "100%" }}>
            <View style={[styles.menu, { backgroundColor: c.carte, borderColor: c.trait }]}>
              {elements.map(({ libelle, icone: Icone, action }) => (
                <Pressable
                  key={libelle}
                  accessibilityRole="menuitem"
                  onPress={() => choisir(action)}
                  style={({ pressed }) => [styles.element, pressed && { backgroundColor: c.bulle }]}
                >
                  <Icone size={20} color={c.doux} strokeWidth={1.8} />
                  <Texte style={{ fontSize: 15 }}>{libelle}</Texte>
                </Pressable>
              ))}
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  choisi: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 14, padding: 12 },
  icone: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  retirer: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  zone: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: 14,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  rond: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  voile: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(22,20,31,0.35)" },
  menu: { margin: 12, borderRadius: 24, borderWidth: 1, padding: 8 },
  element: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 52, paddingHorizontal: 12, borderRadius: 16 },
});
