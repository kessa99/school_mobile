import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EnteteRetour } from "@/components/entete-retour";
import { Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { LIBELLES_ERREUR, segmenter } from "@/lib/erreurs";
import { dateRelative, pluriel } from "@/lib/format";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { Correction } from "@/types/api";

const INTERVALLE_MS = 3000;

/** Une copie corrigée — portage de school_front/src/app/(app)/copies/[id]/detail.tsx. */
export default function DetailCopie() {
  const c = useCouleurs();
  const { etat } = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [donnees, setDonnees] = useState<Correction | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  // La correction tourne en arrière-plan, une dizaine de secondes : on relit la
  // copie jusqu'à ce qu'elle en sorte.
  useEffect(() => {
    let vivant = true;
    let minuteur: ReturnType<typeof setTimeout>;
    function lire() {
      api
        .get<Correction>(`/corrections/${id}`)
        .then((copie) => {
          if (!vivant) return;
          setDonnees(copie);
          if (copie.statut === "en_cours") minuteur = setTimeout(lire, INTERVALLE_MS);
        })
        .catch((e) => vivant && setErreur(e instanceof ErreurApi ? e.message : "Chargement impossible."));
    }
    lire();
    return () => {
      vivant = false;
      clearTimeout(minuteur);
    };
  }, [id]);

  if (etat !== "connecte") return <Redirect href="/connexion" />;

  const carte = [styles.carte, { backgroundColor: c.carte, borderColor: c.trait }];

  function corps() {
    if (erreur) return <Texte style={{ color: c.echec }}>{erreur}</Texte>;
    if (!donnees) return <Texte ton="doux">Chargement…</Texte>;
    if (donnees.statut === "en_cours") {
      return (
        <View style={carte}>
          <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>Je lis ta copie…</Texte>
          <Texte ton="petit">
            Une dizaine de secondes. Tu peux quitter la page, la correction t&apos;attendra dans « Mes copies ».
          </Texte>
        </View>
      );
    }
    if (donnees.statut !== "corrigee") {
      const illisible = donnees.statut === "illisible";
      return (
        <View style={{ alignItems: "center", gap: 4, padding: 16 }}>
          <Texte ton="fort">
            {illisible ? "Je n'arrive pas à lire cette photo" : "La correction a échoué"}
          </Texte>
          <Texte ton="doux" style={{ textAlign: "center", fontSize: 14 }}>
            {illisible
              ? "Reprends-la à plat, bien éclairée, la page entière dans le cadre."
              : "Renvoie la photo dans un instant."}
          </Texte>
        </View>
      );
    }

    const segments = segmenter(donnees.texte_extrait, donnees.erreurs);
    return (
      <>
        <View style={{ gap: 4 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }}>
            <Texte ton="titre" style={{ fontSize: 22 }}>
              {donnees.note_globale === null ? "Copie corrigée" : `${donnees.note_globale}/20`}
            </Texte>
            <Texte ton="petit">{dateRelative(donnees.created_at)}</Texte>
          </View>
          <Texte ton="petit">
            {pluriel(donnees.erreurs.length, "faute")} sur {pluriel(donnees.nb_mots, "mot")} · note
            indicative, calculée à partir des fautes relevées
          </Texte>
        </View>

        {donnees.appreciation ? (
          <View style={carte}>
            <Texte style={{ fontSize: 14, lineHeight: 21 }}>{donnees.appreciation}</Texte>
          </View>
        ) : null}

        <View style={carte}>
          <Texte ton="petit" style={{ fontFamily: POLICES.moyen }}>
            Ta copie, telle que je l&apos;ai lue
          </Texte>
          {/* Les passages fautifs sont marqués là où ils se trouvent. */}
          <Texte style={{ fontSize: 13, lineHeight: 21 }}>
            {segments.map((segment, index) =>
              segment.erreur ? (
                <Texte
                  key={index}
                  style={{
                    fontSize: 13,
                    color: c.echec,
                    backgroundColor: c.echecFond,
                    textDecorationLine: "underline",
                  }}
                >
                  {segment.texte}
                </Texte>
              ) : (
                <Texte key={index} style={{ fontSize: 13 }}>
                  {segment.texte}
                </Texte>
              ),
            )}
          </Texte>
        </View>

        {donnees.erreurs.length > 0 && (
          <View style={{ gap: 8 }}>
            <Texte ton="fort" style={{ fontSize: 14 }}>
              Les fautes, une par une
            </Texte>
            <View style={[styles.liste, { borderColor: c.trait, backgroundColor: c.carte }]}>
              {donnees.erreurs.map((faute, index) => (
                <View
                  key={index}
                  style={[styles.faute, index > 0 && { borderTopWidth: 1, borderTopColor: c.trait }]}
                >
                  <Texte style={{ fontSize: 14 }}>
                    <Texte style={{ fontSize: 14, color: c.echec, textDecorationLine: "line-through" }}>
                      {faute.fragment}
                    </Texte>{" "}
                    → <Texte style={{ fontSize: 14, fontFamily: POLICES.gras }}>{faute.correction}</Texte>
                  </Texte>
                  <Texte ton="petit">
                    <Texte ton="petit" style={{ fontFamily: POLICES.moyen }}>
                      {LIBELLES_ERREUR[faute.type] ?? faute.type}
                    </Texte>{" "}
                    — {faute.explication}
                  </Texte>
                </View>
              ))}
            </View>
          </View>
        )}
      </>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnteteRetour titre="Ma copie" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>{corps()}</ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 8 },
  liste: { borderWidth: 1, borderRadius: 14 },
  faute: { padding: 12, gap: 4 },
});
