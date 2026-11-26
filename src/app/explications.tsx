import { Redirect, router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EnteteRetour } from "@/components/entete-retour";
import { FilExplication } from "@/components/fil-explication";
import { Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { dateRelative } from "@/lib/format";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { Explication } from "@/types/api";

/** D'où venait la question — dit à l'élève dans quel contexte il l'a posée. */
const ORIGINES: Record<string, string> = {
  flashcard: "après une erreur",
  document: "question posée",
  relance: "en creusant",
  passage: "sur un passage du cours",
  piece_jointe: "avec un document joint",
};

/** Les explications passées — portage de school_front/src/app/(app)/explications/page.tsx. */
export default function Explications() {
  const c = useCouleurs();
  const { etat } = useSession();
  const [donnees, setDonnees] = useState<Explication[] | null>(null);
  const [titres, setTitres] = useState<Record<string, string>>({});
  const [erreur, setErreur] = useState<string | null>(null);

  const recharger = useCallback(() => {
    api
      .get<Explication[]>("/explications")
      .then((liste) => {
        setDonnees(liste);
        setErreur(null);
      })
      .catch((e) => setErreur(e instanceof ErreurApi ? e.message : "Chargement impossible."));
  }, []);

  useEffect(() => {
    let vivant = true;
    api
      .get<Explication[]>("/explications")
      .then((liste) => vivant && setDonnees(liste))
      .catch((e) => vivant && setErreur(e instanceof ErreurApi ? e.message : "Chargement impossible."));
    api
      .get<Record<string, string>>("/explications/documents")
      .then((t) => vivant && setTitres(t))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, []);

  if (etat !== "connecte") return <Redirect href="/connexion" />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnteteRetour titre="Explications" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Texte ton="doux" style={{ fontSize: 14 }}>
          Pose-moi une question sur tes cours, ou relis ce que je t&apos;ai déjà expliqué.
        </Texte>

        <View style={{ backgroundColor: c.carte, borderColor: c.trait, borderWidth: 1, borderRadius: 18, padding: 16 }}>
          <FilExplication invite="Qu'est-ce qui te bloque dans ton cours ?" onEchange={recharger} />
        </View>

        {erreur && <Texte ton="petit" style={{ color: c.echec }}>{erreur}</Texte>}
        {!donnees && !erreur && <Texte ton="doux">Chargement…</Texte>}

        {donnees?.length === 0 && (
          <View style={{ alignItems: "center", gap: 4, padding: 16 }}>
            <Texte ton="fort">Aucune explication pour l&apos;instant</Texte>
            <Texte ton="doux" style={{ textAlign: "center", fontSize: 14 }}>
              Quand tu rates une question, touche « Explique-moi ». Tu peux aussi poser ta question ci-dessus.
            </Texte>
          </View>
        )}

        {donnees?.map((explication) => (
          <View
            key={explication.id}
            style={{ backgroundColor: c.carte, borderColor: c.trait, borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 }}
          >
            <View style={{ gap: 4 }}>
              <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>{explication.question}</Texte>
              <Texte ton="petit">
                {ORIGINES[explication.source] ?? "question posée"} · {dateRelative(explication.created_at)}
                {explication.document_id && titres[explication.document_id]
                  ? ` · ${titres[explication.document_id]}`
                  : ""}
              </Texte>
            </View>
            <Texte ton="doux" style={{ fontSize: 13, lineHeight: 20, backgroundColor: c.bulle, borderRadius: 10, padding: 10 }}>
              {explication.reponse}
            </Texte>
          </View>
        ))}

        <Texte ton="petit">
          Je réponds à partir de tes cours.{" "}
          <Texte ton="petit" style={{ textDecorationLine: "underline" }} onPress={() => router.navigate("/cours")}>
            Dépose un cours
          </Texte>{" "}
          si celui qui te bloque n&apos;y est pas encore.
        </Texte>
      </ScrollView>
    </SafeAreaView>
  );
}
