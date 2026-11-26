import { Redirect } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { EnteteRetour } from "@/components/entete-retour";
import { Chargement, Erreur } from "@/components/etats";
import { Texte } from "@/components/ui";
import { dateCourte, pluriel } from "@/lib/format";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type { ListeUtilisateurs } from "@/types/api";

/**
 * Le back-office, en lecture seule — portage de
 * school_front/src/app/(app)/admin/page.tsx. Le tableau du web devient une
 * carte par compte : cinq colonnes ne tiennent pas sur un téléphone.
 */
export default function EcranComptes() {
  const c = useCouleurs();
  const { etat } = useSession();
  const { donnees, chargement, erreur, recharger } = useApi<ListeUtilisateurs>("/admin/utilisateurs");

  if (etat !== "connecte") return <Redirect href="/connexion" />;

  const relies = donnees ? donnees.utilisateurs.filter((u) => u.telegram_lie).length : 0;
  const chiffres = { fontVariant: ["tabular-nums" as const] };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnteteRetour titre="Comptes" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
        {chargement ? (
          <Chargement lignes={4} />
        ) : erreur ? (
          // Un élève reçoit 404 sur cette route : le message le dit sans détour.
          <Erreur message={erreur} onReessayer={recharger} />
        ) : donnees ? (
          <>
            <Texte ton="doux" style={[{ fontSize: 14 }, chiffres]}>
              {pluriel(donnees.total, "compte")} · {relies} relié
              {relies > 1 ? "s" : ""} à Telegram
            </Texte>

            {donnees.utilisateurs.map((compte) => (
              <View
                key={compte.id}
                style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }]}
              >
                <View style={{ gap: 4 }}>
                  <View style={styles.nom}>
                    <Texte style={{ fontFamily: POLICES.moyen, fontSize: 15 }}>
                      {compte.nom ?? "sans nom"}
                    </Texte>
                    {compte.role === "admin" && (
                      <Texte style={[styles.badge, { backgroundColor: c.bulle, color: c.encre }]}>
                        admin
                      </Texte>
                    )}
                    {!compte.actif && (
                      <Texte style={[styles.badge, styles.contour, { borderColor: c.trait, color: c.encre }]}>
                        désactivé
                      </Texte>
                    )}
                  </View>
                  <Texte ton="petit" style={{ fontSize: 12 }}>
                    {compte.email ?? "compte né du bot"}
                  </Texte>
                </View>

                <View style={[styles.grille, { borderTopColor: c.trait }]}>
                  <Case intitule="Telegram">
                    {compte.telegram_lie ? (
                      <Texte style={{ fontSize: 12, color: c.pret }}>relié</Texte>
                    ) : (
                      /* Sans liaison, ce compte ne recevra jamais de question. */
                      <Texte style={{ fontSize: 12, color: c.attention }}>non relié</Texte>
                    )}
                  </Case>
                  <Case intitule="Cours">
                    <Texte style={[{ fontSize: 14 }, chiffres]}>{compte.nb_documents}</Texte>
                  </Case>
                  <Case intitule="Réponses">
                    <Texte style={[{ fontSize: 14 }, chiffres]}>{compte.nb_reponses}</Texte>
                  </Case>
                  <Case intitule="Inscrit">
                    <Texte ton="petit" style={[{ fontSize: 12 }, chiffres]}>
                      {dateCourte(compte.created_at)}
                    </Texte>
                  </Case>
                </View>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Une colonne du tableau web : son en-tête, puis la valeur. */
function Case({ intitule, children }: { intitule: string; children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Texte ton="petit" style={{ fontSize: 11 }}>
        {intitule}
      </Texte>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 12 },
  nom: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 },
  badge: {
    fontSize: 11,
    fontFamily: POLICES.moyen,
    paddingHorizontal: 8,
    paddingVertical: 1,
    borderRadius: 999,
    overflow: "hidden",
  },
  contour: { borderWidth: 1 },
  grille: { flexDirection: "row", gap: 8, borderTopWidth: 1, paddingTop: 10 },
});
