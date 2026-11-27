/**
 * L'accueil — porté depuis school_front/src/app/(app)/tableau-de-bord/page.tsx.
 *
 * Un seul appel, `GET /stats/accueil`, ramène l'aperçu, la semaine d'activité
 * et les dernières réponses. Le menu du compte du web (avatar en haut à droite)
 * devient un bouton rond qui ouvre le profil. Les ancres du web (#activite,
 * #dernieres-reponses) font défiler l'écran jusqu'à la carte.
 */

import { router, type Href } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  useColorScheme,
  type ScrollViewInstance,
} from "react-native";

import { CarteActivite } from "@/components/accueil-activite";
import { Carte, EnteteCarte } from "@/components/accueil-carte";
import { CarteStat } from "@/components/accueil-stat";
import { BandeauTelegram } from "@/components/accueil-telegram";
import { Ecran } from "@/components/ecran";
import { Chargement, Erreur, Vide } from "@/components/etats";
import { Bouton, Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { dateRelative, delta, pluriel, pourcentage } from "@/lib/format";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { Accueil as DonneesAccueil } from "@/types/api";

/** `text-cours` du web : le bleu « en traitement », absent du thème mobile. */
const COURS = { clair: "#2B5CE6", sombre: "#7CA0FF" } as const;

type Ancre = "activite" | "dernieres-reponses";

export default function Accueil() {
  const c = useCouleurs();
  const sombre = useColorScheme() === "dark";
  const { utilisateur } = useSession();
  const [donnees, setDonnees] = useState<DonneesAccueil | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [actualisation, setActualisation] = useState(false);
  // Change à chaque actualisation : la carte d'activité recharge ses trente jours.
  const [generation, setGeneration] = useState(0);
  const defilement = useRef<ScrollViewInstance>(null);
  const ancres = useRef<Partial<Record<Ancre, number>>>({});

  const profilIncomplet =
    utilisateur !== null && (!utilisateur.situation || !utilisateur.objectif);

  const charger = useCallback(async () => {
    try {
      setDonnees(await api.get<DonneesAccueil>("/stats/accueil"));
      setErreur(null);
    } catch (exception) {
      setErreur(exception instanceof ErreurApi ? exception.message : (exception as Error).message);
    }
  }, []);

  useEffect(() => {
    let vivant = true;
    api
      .get<DonneesAccueil>("/stats/accueil")
      .then((resultat) => vivant && setDonnees(resultat))
      .catch((exception) => vivant && setErreur((exception as Error).message));
    return () => {
      vivant = false;
    };
  }, []);

  async function actualiser() {
    setActualisation(true);
    await charger();
    setGeneration((n) => n + 1);
    setActualisation(false);
  }

  function allerA(ancre: Ancre) {
    const y = ancres.current[ancre];
    if (y !== undefined) defilement.current?.scrollTo({ y: Math.max(y - 8, 0), animated: true });
  }

  const initiale = (utilisateur?.nom || utilisateur?.email || "?").charAt(0).toUpperCase();
  const avatar = (
    <Pressable
      onPress={() => router.push("/profil" as Href)}
      accessibilityRole="button"
      accessibilityLabel="Mon profil"
      hitSlop={6}
      style={({ pressed }) => [
        styles.avatar,
        { backgroundColor: c.bulle, borderColor: c.trait, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Texte style={styles.initiale}>{initiale}</Texte>
    </Pressable>
  );

  let contenu: React.ReactNode;
  if (erreur && !donnees) {
    contenu = (
      <Erreur
        message={erreur}
        onReessayer={() => {
          setErreur(null);
          void charger();
        }}
      />
    );
  } else if (!donnees) {
    contenu = <Chargement lignes={4} />;
  } else {
    const { overview, activite, dernieres_reponses } = donnees;
    const evolution = delta(overview.delta_taux_30j);
    contenu = (
      <>
        <BandeauTelegram />

        {profilIncomplet && (
          <Pressable
            onPress={() => router.push("/profil" as Href)}
            accessibilityRole="link"
            style={({ pressed }) => [
              styles.profil,
              { borderColor: pressed ? c.discret : c.trait, backgroundColor: pressed ? c.bulle : "transparent" },
            ]}
          >
            <Texte style={styles.profilTexte}>
              <Texte style={[styles.profilMorceau, { fontFamily: POLICES.moyen }]}>
                Dis-nous qui tu es.
              </Texte>{" "}
              <Texte style={[styles.profilMorceau, { color: c.discret }]}>
                Élève, étudiant, en activité ? Trente secondes pour un outil qui te ressemble.
              </Texte>
            </Texte>
            <Texte style={{ color: c.discret }}>→</Texte>
          </Pressable>
        )}

        {overview.documents.total > 0 && (
          <Carte style={styles.reviser}>
            <Texte style={[styles.corps, { flex: 1 }]}>
              {overview.nb_a_revoir > 0
                ? `${pluriel(overview.nb_a_revoir, "question")} à revoir.`
                : "Une question t'attend peut-être."}
            </Texte>
            <Bouton
              libelle="Réviser"
              onPress={() => router.push("/reviser" as Href)}
              style={styles.petitBouton}
            />
          </Carte>
        )}

        <View style={styles.grille}>
          <View style={styles.rangee}>
            <CarteStat
              intitule="Taux de réussite"
              valeur={pourcentage(overview.taux_reussite)}
              evolution={evolution}
              positif={(overview.delta_taux_30j ?? 0) > 0}
              detail={overview.taux_reussite === null ? "pas encore de réponse" : undefined}
              onPress={() => allerA("activite")}
            />
            <CarteStat
              intitule="Réponses"
              valeur={String(overview.nb_reponses)}
              onPress={() => allerA("dernieres-reponses")}
            />
          </View>
          <View style={styles.rangee}>
            <CarteStat
              intitule="À revoir"
              valeur={String(overview.nb_a_revoir)}
              onPress={() => router.push("/reviser" as Href)}
            />
            <CarteStat
              intitule="Série"
              valeur={`${overview.serie_jours} j`}
              detail={overview.serie_jours > 1 ? "de suite" : undefined}
              onPress={() => allerA("activite")}
            />
          </View>
        </View>

        <Carte>
          <EnteteCarte
            titre="Mes cours"
            action={
              <Pressable onPress={() => router.push("/cours")} hitSlop={8} accessibilityRole="link">
                <Texte style={[styles.lienDiscret, { color: c.discret }]}>Tout voir</Texte>
              </Pressable>
            }
          />
          {overview.documents.total === 0 ? (
            <Vide
              titre="Aucun cours pour l'instant"
              detail="Dépose ton premier cours, une photo ou un PDF, et je te poserai des questions dessus."
              action={
                <Bouton
                  libelle="Déposer un cours"
                  onPress={() => router.push("/cours/nouveau" as Href)}
                  style={styles.petitBouton}
                />
              }
            />
          ) : (
            <Pressable
              onPress={() => router.push("/cours")}
              accessibilityRole="link"
              style={({ pressed }) => [styles.compteurs, pressed && { backgroundColor: c.bulle }]}
            >
              <Texte style={[styles.corps, styles.chiffres, { fontFamily: POLICES.moyen }]}>
                {pluriel(overview.documents.total, "cours", "cours")}
              </Texte>
              <Texte style={[styles.corps, styles.chiffres, { color: c.pret }]}>
                {overview.documents.prets} prêt{overview.documents.prets > 1 ? "s" : ""}
              </Texte>
              {overview.documents.en_traitement > 0 && (
                <Texte
                  style={[styles.corps, styles.chiffres, { color: sombre ? COURS.sombre : COURS.clair }]}
                >
                  {overview.documents.en_traitement} en traitement
                </Texte>
              )}
              {overview.documents.en_erreur > 0 && (
                <Texte style={[styles.corps, styles.chiffres, { color: c.echec }]}>
                  {overview.documents.en_erreur} à reprendre
                </Texte>
              )}
            </Pressable>
          )}
        </Carte>

        <View onLayout={(e) => (ancres.current.activite = e.nativeEvent.layout.y)}>
          <CarteActivite key={generation} semaine={activite} />
        </View>

        <View onLayout={(e) => (ancres.current["dernieres-reponses"] = e.nativeEvent.layout.y)}>
          <Carte>
            <EnteteCarte titre="Dernières réponses" />
            {dernieres_reponses.length === 0 ? (
              <Texte style={[styles.corps, { color: c.discret }]}>
                Tes réponses apparaîtront ici dès que tu auras répondu à une question.
              </Texte>
            ) : (
              <View>
                {dernieres_reponses.map((reponse, index) => (
                  <View
                    key={reponse.flashcard_id + reponse.created_at}
                    style={[
                      styles.reponse,
                      index > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.trait },
                      index === 0 && { paddingTop: 0 },
                      index === dernieres_reponses.length - 1 && { paddingBottom: 0 },
                    ]}
                  >
                    <View
                      style={[
                        styles.point,
                        { backgroundColor: reponse.est_correcte ? c.pret : c.echec },
                      ]}
                    />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Texte style={styles.corps}>{reponse.enonce}</Texte>
                      <Texte style={[styles.meta, { color: c.discret }]}>
                        {dateRelative(reponse.created_at)} · «{" "}
                        {reponse.reponse_donnee}
                        {" "}»
                        {!reponse.est_correcte && ` → ${reponse.reponse_correcte}`}
                      </Texte>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Carte>
        </View>
      </>
    );
  }

  return (
    <Ecran titre="Accueil" droite={avatar}>
      <ScrollView
        ref={defilement}
        contentContainerStyle={styles.contenu}
        refreshControl={
          <RefreshControl refreshing={actualisation} tintColor={c.eclat} onRefresh={actualiser} />
        }
      >
        {contenu}
      </ScrollView>
    </Ecran>
  );
}

const styles = StyleSheet.create({
  contenu: { padding: 16, paddingTop: 4, gap: 20 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  initiale: { fontFamily: POLICES.gras, fontSize: 15, lineHeight: 20 },
  profil: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  profilTexte: { flex: 1, fontSize: 14, lineHeight: 20 },
  profilMorceau: { fontSize: 14, lineHeight: 20 },
  reviser: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  corps: { fontSize: 14, lineHeight: 20 },
  petitBouton: { minHeight: 40, borderRadius: 12, paddingHorizontal: 16 },
  grille: { gap: 10 },
  rangee: { flexDirection: "row", gap: 10 },
  lienDiscret: { fontSize: 12, lineHeight: 16 },
  compteurs: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "baseline",
    columnGap: 20,
    rowGap: 6,
    margin: -8,
    padding: 8,
    borderRadius: 10,
  },
  chiffres: { fontVariant: ["tabular-nums"] },
  reponse: { flexDirection: "row", gap: 10, paddingVertical: 10 },
  point: { marginTop: 7, width: 6, height: 6, borderRadius: 3 },
  meta: { fontSize: 12, lineHeight: 16 },
});
