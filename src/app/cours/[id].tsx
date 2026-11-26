import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChatProf } from "@/components/chat-prof";
import { ApercuFichier } from "@/components/cours-apercu";
import { BadgeEtat } from "@/components/cours-badge";
import {
  ListeARevoir,
  ListeFiches,
  ListeHistorique,
  ListeQuestions,
  QuestionsEcartees,
} from "@/components/cours-onglets";
import { EnteteRetour } from "@/components/entete-retour";
import { Chargement, Erreur } from "@/components/etats";
import { Bouton, Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { routes } from "@/lib/cours-routes";
import { pluriel, pourcentage } from "@/lib/format";
import { LIBELLES_TYPE } from "@/lib/labels";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { useIngestion } from "@/lib/use-ingestion";
import type { DocumentDetail } from "@/types/api";

type Onglet = "questions" | "fiches" | "prof" | "fichier" | "a_revoir" | "historique";

const ONGLETS: { valeur: Onglet; libelle: string }[] = [
  { valeur: "questions", libelle: "Questions" },
  { valeur: "fiches", libelle: "Fiches" },
  { valeur: "prof", libelle: "Prof" },
  { valeur: "fichier", libelle: "Fichier" },
  { valeur: "a_revoir", libelle: "À revoir" },
  { valeur: "historique", libelle: "Historique" },
];

/** La page d'un cours — portage de school_front/src/app/(app)/documents/[id]/detail.tsx. */
export default function PageCours() {
  const c = useCouleurs();
  const { etat } = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();

  if (etat !== "connecte") return <Redirect href="/connexion" />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnteteRetour titre="Mes cours" />
      <DetailDocument documentId={id} />
    </SafeAreaView>
  );
}

function DetailDocument({ documentId }: { documentId: string }) {
  const { donnees, chargement, erreur, recharger } = useApi<DocumentDetail>(`/documents/${documentId}`);
  // On arrive d'une carte de cours pour voir ses questions : elles d'abord.
  const [onglet, setOnglet] = useState<Onglet>("questions");

  if (chargement) {
    return (
      <View style={{ padding: 16 }}>
        <Chargement lignes={3} />
      </View>
    );
  }
  if (erreur) {
    return (
      <View style={{ padding: 16 }}>
        <Erreur message={erreur} onReessayer={recharger} />
      </View>
    );
  }
  if (!donnees) return null;

  // Le suivi du traitement part de l'état lu avec le cours : il repart à neuf
  // quand une relecture (après une relance) en rapporte un autre.
  const cle = `${donnees.ingestion?.statut}-${donnees.ingestion?.started_at}`;
  return (
    <Contenu
      key={cle}
      documentId={documentId}
      donnees={donnees}
      recharger={recharger}
      onglet={onglet}
      setOnglet={setOnglet}
    />
  );
}

function Contenu({
  documentId,
  donnees,
  recharger,
  onglet,
  setOnglet,
}: {
  documentId: string;
  donnees: DocumentDetail;
  recharger: () => void;
  onglet: Onglet;
  setOnglet: (onglet: Onglet) => void;
}) {
  const c = useCouleurs();
  const { ingestion, enCours } = useIngestion(documentId, donnees.ingestion);
  const [relance, setRelance] = useState(false);

  const etat = ingestion ?? donnees.ingestion;

  async function relancer() {
    setRelance(true);
    try {
      await api.post(`/documents/${documentId}/relancer`);
      Alert.alert("Traitement relancé.");
      recharger();
    } catch (exception) {
      Alert.alert(exception instanceof ErreurApi ? exception.message : "La relance a échoué.");
    } finally {
      setRelance(false);
    }
  }

  // Six onglets ne tiennent pas sur un téléphone : la rangée défile.
  const barre = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={[styles.onglets, { backgroundColor: c.bulle }]}
    >
      {ONGLETS.map(({ valeur, libelle }) => {
        const actif = onglet === valeur;
        return (
          <Pressable
            key={valeur}
            accessibilityRole="tab"
            accessibilityState={{ selected: actif }}
            onPress={() => setOnglet(valeur)}
            style={[styles.onglet, actif && { backgroundColor: c.carte }]}
          >
            <Text style={[styles.ongletTexte, { color: actif ? c.encre : c.doux }]}>{libelle}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  // Le prof a son propre fil qui défile et sa barre de saisie : il prend
  // l'écran sous les onglets, au lieu d'un cadre dans la page qui défile.
  if (onglet === "prof") {
    return (
      <View style={{ flex: 1 }}>
        <View style={{ paddingHorizontal: 16, paddingBottom: 4 }}>{barre}</View>
        <ChatProf documentId={documentId} titre={donnees.titre} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 20 }} keyboardShouldPersistTaps="handled">
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
          <Texte style={{ flex: 1, fontFamily: POLICES.gras, fontSize: 18, lineHeight: 24 }}>{donnees.titre}</Texte>
          {etat && <BadgeEtat statut={etat.statut} progression={etat.progression} />}
        </View>
        <Texte ton="petit" style={{ fontSize: 12 }}>
          {LIBELLES_TYPE[donnees.type]}
          {donnees.matiere && ` · ${donnees.matiere}`}
          {donnees.nb_questions > 0 && ` · ${pluriel(donnees.nb_questions, "question")}`}
        </Texte>
        {etat?.statut === "pret" && donnees.nb_questions > 0 && (
          <Bouton
            libelle="Réviser ce cours"
            // L'onglet Réviser ne lit pas encore de cours choisi : il s'ouvre tel quel.
            onPress={() => router.push(routes.reviser)}
            style={[styles.petitBouton, { alignSelf: "flex-start", marginTop: 6 }]}
          />
        )}
      </View>

      {enCours && etat && (
        <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }]}>
          <View style={[styles.jauge, { backgroundColor: c.bulle }]}>
            <View
              style={[
                styles.jaugePleine,
                { backgroundColor: c.encre, width: `${Math.max(0, Math.min(100, etat.progression))}%` },
              ]}
            />
          </View>
          <Texte ton="petit" style={{ fontSize: 12 }}>
            Je lis ton cours et j&apos;en tire des questions. Tu peux fermer la page : les questions
            t&apos;attendront dans « Réviser ».
          </Texte>
        </View>
      )}

      {etat?.statut === "erreur" && (
        <View style={[styles.carte, { backgroundColor: c.echecFond, borderColor: c.echec, gap: 12 }]}>
          <Texte style={{ fontSize: 14, color: c.echec }}>{etat.message_erreur ?? "Le traitement a échoué."}</Texte>
          <Bouton
            libelle={relance ? "Relance…" : "Relancer le traitement"}
            variante="contour"
            onPress={relancer}
            disabled={relance}
            style={[styles.petitBouton, { alignSelf: "flex-start" }]}
          />
        </View>
      )}

      {donnees.nb_repondues > 0 && (
        <View style={[styles.chiffres, { borderColor: c.trait }]}>
          <Chiffre libelle="Réussite" valeur={pourcentage(donnees.taux_reussite)} />
          <Chiffre libelle="Répondues" valeur={String(donnees.nb_repondues)} />
          <Chiffre libelle="À revoir" valeur={String(donnees.nb_a_revoir)} />
        </View>
      )}

      {donnees.nb_sans_reponse > 0 && (
        <QuestionsEcartees documentId={documentId} nombre={donnees.nb_sans_reponse} />
      )}

      <View style={{ gap: 12 }}>
        {barre}
        {onglet === "fiches" && <ListeFiches documentId={documentId} />}
        {onglet === "questions" && <ListeQuestions documentId={documentId} />}
        {onglet === "fichier" && <ApercuFichier documentId={documentId} titre={donnees.titre} />}
        {onglet === "a_revoir" && <ListeARevoir documentId={documentId} />}
        {onglet === "historique" && <ListeHistorique documentId={documentId} />}
      </View>
    </ScrollView>
  );
}

function Chiffre({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <View>
      <Texte ton="petit" style={{ fontSize: 12 }}>
        {libelle}
      </Texte>
      <Texte style={{ fontFamily: POLICES.gras, fontSize: 18, lineHeight: 24, fontVariant: ["tabular-nums"] }}>
        {valeur}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  petitBouton: { minHeight: 38, borderRadius: 12, paddingHorizontal: 14 },
  carte: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  jauge: { height: 6, borderRadius: 3, overflow: "hidden" },
  jaugePleine: { height: "100%", borderRadius: 3 },
  chiffres: { flexDirection: "row", gap: 24, borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 12 },
  onglets: { padding: 3, borderRadius: 12, gap: 2 },
  onglet: { borderRadius: 9, paddingHorizontal: 12, paddingVertical: 6 },
  ongletTexte: { fontFamily: POLICES.moyen, fontSize: 14 },
});
