/**
 * L'activité de l'accueil — pendant de CarteActivite
 * (school_front/src/app/(app)/tableau-de-bord/page.tsx) et de
 * school_front/src/components/barres-activite.tsx.
 *
 * Réponses par jour, justes et ratées empilées, en simples vues : aucune
 * librairie de graphiques pour trente barres. Le web montre le détail d'un jour
 * au survol ; ici, on touche une barre (et on la retouche pour l'effacer).
 */

import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { jourDeLaSemaine, pluriel } from "@/lib/format";
import { POLICES, useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type { Activite, JourActivite } from "@/types/api";

import { Carte, EnteteCarte } from "./accueil-carte";
import { Chargement } from "./etats";
import { Texte } from "./ui";

const PERIODES = [7, 30] as const;

/** L'activité, sur sept jours (déjà chargée avec l'accueil) ou trente. */
export function CarteActivite({ semaine }: { semaine: Activite }) {
  const c = useCouleurs();
  const [periode, setPeriode] = useState<(typeof PERIODES)[number]>(7);
  const { donnees: mois, chargement } = useApi<Activite>(
    periode === 30 ? "/stats/activite?jours=30" : null,
  );
  const activite = periode === 30 ? mois : semaine;

  return (
    <Carte>
      <EnteteCarte
        titre="Activité"
        action={
          <View
            accessibilityRole="radiogroup"
            accessibilityLabel="Période"
            style={[styles.periodes, { borderColor: c.trait }]}
          >
            {PERIODES.map((jours) => {
              const actif = periode === jours;
              return (
                <Pressable
                  key={jours}
                  onPress={() => setPeriode(jours)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: actif }}
                  hitSlop={4}
                  style={[styles.periode, actif && { backgroundColor: c.encre }]}
                >
                  <Texte
                    style={[styles.periodeTexte, { color: actif ? c.fond : c.discret }]}
                  >
                    {jours} j
                  </Texte>
                </Pressable>
              );
            })}
          </View>
        }
      />
      {activite && !(periode === 30 && chargement) ? (
        <View>
          <BarresActivite jours={activite.jours} />
          <Texte style={[styles.resume, { color: c.discret }]}>
            {activite.total === 0
              ? "Aucune réponse sur la période."
              : `${pluriel(activite.total, "réponse")} en ${periode} jours.`}
          </Texte>
        </View>
      ) : (
        <Chargement lignes={2} />
      )}
    </Carte>
  );
}

function dateLongue(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function majuscule(texte: string): string {
  return texte.charAt(0).toUpperCase() + texte.slice(1);
}

function BarresActivite({ jours }: { jours: JourActivite[] }) {
  const c = useCouleurs();
  const [focus, setFocus] = useState<number | null>(null);
  const maximum = Math.max(...jours.map((j) => j.nb_reponses), 1);
  const dense = jours.length > 10;
  const jour = focus !== null ? jours[focus] : null;

  return (
    <View style={{ gap: 8 }}>
      {/* L'info-bulle occupe toujours sa place : le graphique ne saute pas. */}
      <Texte
        accessibilityLiveRegion="polite"
        numberOfLines={1}
        style={[styles.bulle, { color: c.discret }]}
      >
        {jour ? (
          <>
            <Texte style={[styles.bulle, { fontFamily: POLICES.moyen, color: c.encre }]}>
              {majuscule(dateLongue(jour.date))}
            </Texte>
            {" · "}
            {jour.nb_reponses === 0
              ? "aucune réponse"
              : `${pluriel(jour.nb_reponses, "réponse")}, ${jour.nb_correctes} juste${
                  jour.nb_correctes > 1 ? "s" : ""
                }`}
          </>
        ) : (
          "Touche une barre pour voir le détail du jour."
        )}
      </Texte>

      <View style={[styles.barres, { gap: dense ? 2 : 6 }]}>
        {jours.map((j, index) => {
          const hauteur = (j.nb_reponses / maximum) * 100;
          const partJuste = j.nb_reponses ? (j.nb_correctes / j.nb_reponses) * 100 : 0;
          const actif = focus === index;
          // Sur trente jours, une étiquette sur cinq suffit à se repérer.
          const etiquette = !dense
            ? jourDeLaSemaine(j.date)
            : index % 5 === 0 || index === jours.length - 1
              ? String(new Date(`${j.date}T12:00:00`).getDate())
              : "";

          return (
            <Pressable
              key={j.date}
              onPress={() => setFocus(actif ? null : index)}
              accessibilityRole="button"
              accessibilityLabel={`${dateLongue(j.date)} : ${pluriel(j.nb_reponses, "réponse")}, ${j.nb_correctes} justes`}
              style={styles.colonne}
            >
              <View style={styles.zone}>
                <View
                  style={[
                    styles.barre,
                    {
                      // Les jours vides gardent un trait : le creux doit se voir.
                      height: `${Math.max(hauteur, 3)}%`,
                      opacity: focus !== null && !actif ? 0.4 : 1,
                      backgroundColor: j.nb_reponses ? undefined : c.bulle,
                    },
                  ]}
                >
                  {j.nb_reponses > 0 && (
                    <>
                      <View style={{ height: `${partJuste}%`, backgroundColor: c.pret }} />
                      <View style={{ flex: 1, backgroundColor: c.echec, opacity: 0.7 }} />
                    </>
                  )}
                </View>
              </View>
              <Texte
                style={[
                  styles.etiquette,
                  actif
                    ? { fontFamily: POLICES.gras, color: c.encre }
                    : { color: c.discret },
                ]}
              >
                {etiquette}
              </Texte>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.legende}>
        <View style={styles.cle}>
          <View style={[styles.pastille, { backgroundColor: c.pret }]} />
          <Texte style={[styles.legendeTexte, { color: c.discret }]}>justes</Texte>
        </View>
        <View style={styles.cle}>
          <View style={[styles.pastille, { backgroundColor: c.echec, opacity: 0.7 }]} />
          <Texte style={[styles.legendeTexte, { color: c.discret }]}>ratées</Texte>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  periodes: { flexDirection: "row", borderWidth: 1, borderRadius: 10, padding: 2 },
  periode: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  periodeTexte: { fontFamily: POLICES.moyen, fontSize: 12, lineHeight: 16 },
  resume: { paddingTop: 12, fontSize: 12, lineHeight: 16 },
  bulle: { fontSize: 12, lineHeight: 20, height: 20 },
  barres: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  colonne: { flex: 1, alignItems: "center", gap: 6 },
  zone: { height: 96, width: "100%", justifyContent: "flex-end" },
  barre: { width: "100%", flexDirection: "column-reverse", overflow: "hidden", borderRadius: 2 },
  etiquette: { height: 12, fontSize: 10, lineHeight: 12, fontVariant: ["tabular-nums"] },
  legende: { flexDirection: "row", gap: 16 },
  cle: { flexDirection: "row", alignItems: "center", gap: 6 },
  pastille: { width: 8, height: 8, borderRadius: 2 },
  legendeTexte: { fontSize: 11, lineHeight: 14 },
});
