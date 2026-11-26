import { Redirect, router } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ZoneDepot } from "@/components/cours-depot";
import { ChampMatiere } from "@/components/cours-matiere";
import { ChampChoix } from "@/components/cours-select";
import { EnteteRetour } from "@/components/entete-retour";
import { Bouton, Champ, Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { routes } from "@/lib/cours-routes";
import { joindre, type Piece } from "@/lib/piece";
import { useSession } from "@/lib/session";
import { useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type { Document, TypeDocument } from "@/types/api";

/** Les formats du web (.pdf,.jpg,.jpeg,.png,.webp), en types MIME pour le sélecteur. */
const FORMATS = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const MAX_MO = 80;

const TYPES: { valeur: TypeDocument; libelle: string }[] = [
  { valeur: "cours", libelle: "Cours" },
  { valeur: "examen_passe", libelle: "Examen passé" },
  { valeur: "question_isolee", libelle: "Questions isolées" },
];

/** Déposer un cours — portage de school_front/src/app/(app)/documents/nouveau/page.tsx. */
export default function NouveauCours() {
  const c = useCouleurs();
  const { etat } = useSession();
  const [fichier, setFichier] = useState<Piece | null>(null);
  const [titre, setTitre] = useState("");
  const [type, setType] = useState<TypeDocument>("cours");
  const [matiere, setMatiere] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const { donnees: documents } = useApi<Document[]>(etat === "connecte" ? "/documents" : null);
  const dejaUtilisees = [
    ...new Set((documents ?? []).map((d) => d.matiere).filter((m): m is string => !!m)),
  ];

  if (etat !== "connecte") return <Redirect href="/connexion" />;

  const trop_lourd = fichier !== null && (fichier.taille ?? 0) > MAX_MO * 1024 * 1024;
  const pret = fichier !== null && titre.trim().length > 0 && !trop_lourd;

  async function envoyer() {
    if (!pret || !fichier) return;

    setEnvoi(true);
    try {
      const donnees = new FormData();
      await joindre(donnees, "file", fichier);
      donnees.append("titre", titre.trim());
      donnees.append("type", type);
      if (matiere.trim()) donnees.append("matiere", matiere.trim());
      const document = await api.envoyerFichier<Document>("/documents", donnees);
      router.replace(routes.cours(document.id));
    } catch (exception) {
      setEnvoi(false);
      // Le message vient du backend : il dit quoi faire, pas seulement ce qui cloche.
      Alert.alert(exception instanceof ErreurApi ? exception.message : "Le dépôt a échoué. Réessaie.");
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnteteRetour titre="Déposer un cours" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }]}>
            <ZoneDepot
              fichier={fichier}
              formats={FORMATS}
              maxMo={MAX_MO}
              aide={`PDF ou photo (JPG, PNG, WEBP) · ${MAX_MO} Mo au plus · 40 pages si le document est scanné`}
              onChange={(choisi) => {
                setFichier(choisi);
                if (choisi && !titre) {
                  setTitre(choisi.nom.replace(/\.[^.]+$/, ""));
                }
              }}
            />

            <Champ
              libelle="Titre"
              value={titre}
              onChangeText={setTitre}
              placeholder="Fractions et décimaux"
              maxLength={200}
            />

            <ChampChoix libelle="Type" valeur={type} options={TYPES} onChange={setType} />

            <ChampMatiere
              libelle="Matière"
              valeur={matiere}
              onChange={setMatiere}
              dejaUtilisees={dejaUtilisees}
            />
          </View>

          <View style={{ gap: 10 }}>
            <Bouton libelle={envoi ? "Envoi…" : "Déposer"} disabled={!pret || envoi} onPress={envoyer} />
            <Texte ton="petit" style={{ fontSize: 12, textAlign: "center" }}>
              Le traitement se fait tout seul. Tu peux fermer la page.
            </Texte>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 16 },
});
