import * as ImagePicker from "expo-image-picker";
import { Redirect, router } from "expo-router";
import { Camera, ImageIcon, X } from "lucide-react-native";
import { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EnteteRetour } from "@/components/entete-retour";
import { Chargement, Erreur, Vide } from "@/components/etats";
import { Bouton, Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { dateRelative, pluriel, taille } from "@/lib/format";
import { joindre, type Piece } from "@/lib/piece";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type { CopieResume, ListeCopies, StatutCopie } from "@/types/api";

const MAX_MO = 10;

/** Ce qu'on dit d'une copie qui n'a pas (encore) de note. */
const ETATS: Partial<Record<StatutCopie, string>> = {
  en_cours: "correction en cours",
  illisible: "photo illisible",
  echec: "correction impossible",
};

/** Mes copies — portage de school_front/src/app/(app)/copies/page.tsx. */
export default function EcranCopies() {
  const c = useCouleurs();
  const { etat } = useSession();
  const { donnees, chargement, erreur, recharger } = useApi<ListeCopies>("/corrections");

  if (etat !== "connecte") return <Redirect href="/connexion" />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnteteRetour titre="Mes copies" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
        {chargement ? (
          <Chargement lignes={3} />
        ) : erreur ? (
          <Erreur message={erreur} onReessayer={recharger} />
        ) : donnees ? (
          <>
            <Texte ton="doux" style={{ fontSize: 14 }}>
              Envoie la photo d&apos;une rédaction, je te la corrige.
            </Texte>

            <DeposerCopie />

            {donnees.copies.length === 0 ? (
              <Vide
                titre="Aucune copie corrigée"
                detail="Une page à plat, bien éclairée. Je relève les fautes et je t'explique chacune. Tu peux aussi l'envoyer en photo au bot Telegram."
              />
            ) : (
              <>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <CarteStat
                    intitule="Moyenne"
                    valeur={donnees.moyenne === null ? "—" : `${donnees.moyenne}/20`}
                    detail="note indicative"
                  />
                  <CarteStat intitule="Copies" valeur={String(donnees.copies.length)} />
                </View>

                <View style={{ gap: 8 }}>
                  {donnees.copies.map((copie) => (
                    <Pressable
                      key={copie.id}
                      accessibilityRole="link"
                      onPress={() => router.push(`/copie/${copie.id}`)}
                      style={({ pressed }) => [
                        styles.carte,
                        styles.ligne,
                        { backgroundColor: c.carte, borderColor: pressed ? c.doux : c.trait },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 2 }}>
                        <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>
                          {copie.statut === "corrigee"
                            ? `${pluriel(copie.nb_erreurs, "faute")} sur ${pluriel(copie.nb_mots, "mot")}`
                            : ETATS[copie.statut]}
                        </Texte>
                        <Texte ton="petit" style={{ fontSize: 12 }}>
                          {dateRelative(copie.created_at)}
                        </Texte>
                      </View>
                      <Note copie={copie} />
                    </Pressable>
                  ))}
                </View>
              </>
            )}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Pendant de school_front/src/components/carte-stat.tsx, sans lien ni évolution. */
function CarteStat({ intitule, valeur, detail }: { intitule: string; valeur: string; detail?: string }) {
  const c = useCouleurs();
  return (
    <View style={[styles.carte, { flex: 1, gap: 4, backgroundColor: c.carte, borderColor: c.trait }]}>
      <Texte ton="petit" style={{ fontSize: 12 }}>
        {intitule}
      </Texte>
      <Texte style={{ fontFamily: POLICES.gras, fontSize: 24, lineHeight: 30, fontVariant: ["tabular-nums"] }}>
        {valeur}
      </Texte>
      {detail && (
        <Texte ton="petit" style={{ fontSize: 12 }}>
          {detail}
        </Texte>
      )}
    </View>
  );
}

function Note({ copie }: { copie: CopieResume }) {
  const c = useCouleurs();
  const style = { fontFamily: POLICES.gras, fontSize: 18, fontVariant: ["tabular-nums" as const] };
  if (copie.statut !== "corrigee" || copie.note_globale === null) {
    return <Texte style={[style, { color: c.doux }]}>—</Texte>;
  }
  return <Texte style={style}>{copie.note_globale}/20</Texte>;
}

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

/**
 * Même geste que pour un cours : on choisit, on vérifie, on envoie. Le
 * glisser-déposer du web devient la caméra ou la galerie du téléphone.
 */
function DeposerCopie() {
  const c = useCouleurs();
  const [fichier, setFichier] = useState<Piece | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const trop_lourd = fichier?.taille !== undefined && fichier.taille > MAX_MO * 1024 * 1024;

  function choisir(piece: Piece | null) {
    if (!piece) return;
    setErreur(null);
    setFichier(piece);
  }

  async function envoyer() {
    if (!fichier || trop_lourd) return;
    setEnvoi(true);
    setErreur(null);
    const donnees = new FormData();
    try {
      await joindre(donnees, "file", fichier);
      const copie = await api.envoyerFichier<CopieResume>("/corrections", donnees);
      router.push(`/copie/${copie.id}`);
    } catch (exception) {
      setEnvoi(false);
      // Pas de toast sur mobile : l'erreur reste sous le bouton.
      setErreur(exception instanceof ErreurApi ? exception.message : "L'envoi a échoué. Réessaie.");
    }
  }

  return (
    <View style={[styles.carte, { gap: 12, backgroundColor: c.carte, borderColor: c.trait }]}>
      {fichier ? (
        <View
          style={[
            styles.fichier,
            trop_lourd
              ? { borderColor: c.echec, backgroundColor: c.echecFond }
              : { borderColor: c.trait, backgroundColor: c.bulle },
          ]}
        >
          <View style={[styles.icone, { backgroundColor: c.fond }]}>
            <ImageIcon size={20} color={c.doux} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Texte numberOfLines={1} style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>
              {fichier.nom}
            </Texte>
            {fichier.taille !== undefined && (
              <Texte ton="petit" style={{ fontSize: 12, color: trop_lourd ? c.echec : c.discret }}>
                {taille(fichier.taille)}
                {trop_lourd && ` : au-delà de ${MAX_MO} Mo`}
              </Texte>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retirer le fichier"
            hitSlop={10}
            onPress={() => setFichier(null)}
            style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
          >
            <X size={18} color={c.doux} />
          </Pressable>
        </View>
      ) : (
        <View style={[styles.zone, { borderColor: c.trait }]}>
          <View style={{ flexDirection: "row", gap: 10, alignSelf: "stretch" }}>
            <BoutonSource
              libelle="Prendre une photo"
              icone={<Camera size={18} color={c.encre} />}
              onPress={async () => choisir(await prendrePhoto())}
            />
            <BoutonSource
              libelle="Choisir une photo"
              icone={<ImageIcon size={18} color={c.encre} />}
              onPress={async () => choisir(await choisirPhoto())}
            />
          </View>
          <Texte ton="petit" style={{ fontSize: 12, textAlign: "center" }}>
            {`JPG, PNG ou WEBP · ${MAX_MO} Mo au plus · une page par photo`}
          </Texte>
        </View>
      )}

      <Bouton
        libelle={envoi ? "Envoi…" : "Faire corriger"}
        onPress={envoyer}
        disabled={!fichier || trop_lourd || envoi}
      />
      {erreur && (
        <Texte ton="petit" accessibilityRole="alert" style={{ color: c.echec, fontSize: 14 }}>
          {erreur}
        </Texte>
      )}
      <Texte ton="petit" style={{ fontSize: 12 }}>
        La correction se fait toute seule. Tu peux fermer la page.
      </Texte>
    </View>
  );
}

function BoutonSource({
  libelle,
  icone,
  onPress,
}: {
  libelle: string;
  icone: React.ReactNode;
  onPress: () => void;
}) {
  const c = useCouleurs();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.source,
        { borderColor: c.trait, backgroundColor: pressed ? c.bulle : c.carte },
      ]}
    >
      {icone}
      <Texte style={{ fontFamily: POLICES.moyen, fontSize: 13, textAlign: "center" }}>{libelle}</Texte>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 16, padding: 14 },
  ligne: { flexDirection: "row", alignItems: "center", gap: 12 },
  zone: {
    borderWidth: 2,
    borderStyle: "dashed",
    borderRadius: 14,
    padding: 16,
    gap: 12,
    alignItems: "center",
  },
  source: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  fichier: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 14, padding: 12 },
  icone: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
