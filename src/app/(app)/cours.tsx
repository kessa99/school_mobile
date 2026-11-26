import { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { Ecran } from "@/components/ecran";
import { Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { useCouleurs } from "@/lib/theme";
import type { Document, StatutIngestion } from "@/types/api";

const STATUTS: Record<StatutIngestion, string> = {
  en_attente: "En attente",
  extraction: "Lecture du document",
  indexation: "Rangement",
  generation: "Questions en préparation",
  pret: "Prêt",
  erreur: "Échec de la lecture",
};

/** Mes cours : la liste, tirée vers le bas pour l'actualiser. Le dépôt viendra ensuite. */
export default function Cours() {
  const c = useCouleurs();
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [actualisation, setActualisation] = useState(false);

  const charger = useCallback(async () => {
    try {
      setDocuments(await api.get<Document[]>("/documents"));
      setErreur(null);
    } catch (exception) {
      setErreur(exception instanceof ErreurApi ? exception.message : "Chargement impossible.");
    }
  }, []);

  useEffect(() => {
    let vivant = true;
    api
      .get<Document[]>("/documents")
      .then((liste) => vivant && setDocuments(liste))
      .catch((exception) =>
        vivant && setErreur(exception instanceof ErreurApi ? exception.message : "Chargement impossible."),
      );
    return () => {
      vivant = false;
    };
  }, []);

  return (
    <Ecran titre="Mes cours">
      <FlatList
        data={documents ?? []}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ padding: 16, gap: 10, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={actualisation}
            tintColor={c.eclat}
            onRefresh={async () => {
              setActualisation(true);
              await charger();
              setActualisation(false);
            }}
          />
        }
        ListEmptyComponent={
          <View style={styles.vide}>
            <Texte ton="doux" style={{ textAlign: "center" }}>
              {erreur ?? (documents ? "Aucun cours pour l'instant." : "Chargement…")}
            </Texte>
          </View>
        }
        renderItem={({ item }) => {
          const statut = item.ingestion?.statut ?? "en_attente";
          return (
            <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }]}>
              <Texte ton="fort" numberOfLines={2}>
                {item.titre}
              </Texte>
              <Texte ton="petit">
                {[item.matiere, STATUTS[statut], item.nb_pages ? `${item.nb_pages} p.` : null]
                  .filter(Boolean)
                  .join(" · ")}
              </Texte>
              {item.nb_a_revoir > 0 && (
                <Texte ton="petit" style={{ color: c.eclat }}>
                  {item.nb_a_revoir} à revoir
                </Texte>
              )}
            </View>
          );
        }}
      />
    </Ecran>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 4 },
  vide: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
});
