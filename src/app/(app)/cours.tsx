import { router } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

import { CarteCours } from "@/components/cours-carte";
import { Ecran } from "@/components/ecran";
import { Chargement, Erreur, Vide } from "@/components/etats";
import { Bouton } from "@/components/ui";
import { routes } from "@/lib/cours-routes";
import { useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type { Document } from "@/types/api";

/** Mes cours — portage de school_front/src/app/(app)/documents/page.tsx. */
export default function Cours() {
  const c = useCouleurs();
  const { donnees, chargement, erreur, recharger } = useApi<Document[]>("/documents");
  const [actualisation, setActualisation] = useState(false);

  const deposer = (
    <Bouton
      libelle="Déposer un cours"
      onPress={() => router.push(routes.nouveauCours)}
      style={styles.petitBouton}
    />
  );

  return (
    <Ecran titre="Mes cours" droite={deposer}>
      <FlatList
        data={donnees ?? []}
        keyExtractor={(d) => d.id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 12, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={actualisation}
            tintColor={c.eclat}
            onRefresh={() => {
              // Tiré vers le bas : le pendant mobile du rechargement de la page.
              setActualisation(true);
              recharger();
              setTimeout(() => setActualisation(false), 600);
            }}
          />
        }
        ListHeaderComponent={
          chargement || erreur ? (
            <View>
              {chargement && <Chargement />}
              {erreur && <Erreur message={erreur} onReessayer={recharger} />}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          donnees?.length === 0 ? (
            <Vide
              titre="Aucun cours déposé"
              detail="Envoie une photo de tes pages ou un PDF. J'en tire des questions, et je te les pose une à une."
              action={deposer}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          // Une carte seule sur sa ligne garde la largeur d'une demi-colonne.
          <View style={{ flex: 1, maxWidth: "48%" }}>
            <CarteCours document={item} />
          </View>
        )}
      />
    </Ecran>
  );
}

const styles = StyleSheet.create({
  petitBouton: { minHeight: 38, borderRadius: 12, paddingHorizontal: 14 },
});
