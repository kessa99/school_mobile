/**
 * Les onglets de la page d'un cours — portage des listes de
 * school_front/src/app/(app)/documents/[id]/detail.tsx.
 */

import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { dateRelative, pluriel, prochaineRevision } from "@/lib/format";
import { POLICES, useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type {
  NatureSection,
  QuestionARevoir,
  QuestionDuCours,
  QuestionHistorique,
  QuestionSansReponse,
  Section,
} from "@/types/api";

import { Chargement, Erreur, Vide } from "./etats";
import { Bouton, Texte } from "./ui";

/** Un exercice sans corrigé a été résolu par le modèle : l'élève doit le savoir. */
export function MentionSolutionIa({ compacte = false }: { compacte?: boolean }) {
  const c = useCouleurs();
  if (compacte) {
    return (
      <View style={[styles.pastille, { backgroundColor: c.attentionFond }]}>
        <Text style={[styles.pastilleTexte, { color: c.attention }]}>Solution proposée par l&apos;IA</Text>
      </View>
    );
  }
  return (
    <Texte
      style={{
        fontSize: 12,
        lineHeight: 17,
        color: c.attention,
        backgroundColor: c.attentionFond,
        borderColor: c.attention,
        borderWidth: StyleSheet.hairlineWidth,
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
      }}
    >
      Solution proposée par l&apos;IA, faute de corrigé dans ton document : elle peut contenir une erreur.
    </Texte>
  );
}

/**
 * Questions relevées dans une épreuve dont la réponse n'a pu être prouvée.
 *
 * Sans cette carte, l'élève verrait une épreuve de vingt questions n'en produire
 * que douze, sans savoir où sont passées les huit autres.
 */
export function QuestionsEcartees({ documentId, nombre }: { documentId: string; nombre: number }) {
  const c = useCouleurs();
  const { donnees } = useApi<QuestionSansReponse[]>(`/documents/${documentId}/questions-sans-reponse`);

  return (
    <View style={[styles.carte, { borderColor: c.attention, backgroundColor: c.attentionFond, gap: 10 }]}>
      <View style={{ gap: 4 }}>
        <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>
          {pluriel(nombre, "question écartée", "questions écartées")}
        </Texte>
        <Texte ton="petit" style={{ fontSize: 12 }}>
          Je n&apos;ai trouvé leur réponse ni dans l&apos;épreuve, ni dans tes autres cours. Je préfère ne pas
          te les poser plutôt que d&apos;inventer une correction. Dépose le cours correspondant et elles
          reviendront.
        </Texte>
      </View>
      {donnees && donnees.length > 0 && (
        <View style={{ gap: 4, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.attention, paddingTop: 10 }}>
          {donnees.map((question) => (
            <Texte key={question.id} ton="petit" style={{ fontSize: 12 }}>
              {question.enonce}
            </Texte>
          ))}
        </View>
      )}
    </View>
  );
}

export function ListeARevoir({ documentId }: { documentId: string }) {
  const c = useCouleurs();
  const { donnees, chargement, erreur, recharger } = useApi<QuestionARevoir[]>(
    `/documents/${documentId}/flashcards?filtre=a_revoir`,
  );

  if (chargement) return <Chargement lignes={2} />;
  if (erreur) return <Erreur message={erreur} onReessayer={recharger} />;
  if (!donnees?.length) {
    return (
      <Vide
        titre="Rien à revoir"
        detail="Les questions que tu rates réapparaissent ici, avec la date à laquelle je te les reposerai."
      />
    );
  }

  return (
    <View>
      {donnees.map((question, index) => (
        <View key={question.id} style={[styles.ligne, index > 0 && { borderTopColor: c.trait, borderTopWidth: 1 }]}>
          <Texte style={{ fontSize: 14, lineHeight: 19 }}>{question.enonce}</Texte>
          <Texte ton="petit" style={{ fontSize: 12 }}>
            {question.nb_essais > 1 ? `ratée ${question.nb_essais} fois` : "ratée 1 fois"} ·{" "}
            {prochaineRevision(question.prochaine_revision)}
          </Texte>
        </View>
      ))}
    </View>
  );
}

export function ListeHistorique({ documentId }: { documentId: string }) {
  const c = useCouleurs();
  const { donnees, chargement, erreur, recharger } = useApi<QuestionHistorique[]>(
    `/documents/${documentId}/flashcards?filtre=historique`,
  );

  if (chargement) return <Chargement lignes={2} />;
  if (erreur) return <Erreur message={erreur} onReessayer={recharger} />;
  if (!donnees?.length) {
    return (
      <Vide
        titre="Aucune réponse pour l'instant"
        detail="Tes réponses arriveront ici dès que tu auras répondu à une question."
      />
    );
  }

  return (
    <View>
      {donnees.map((question, index) => (
        <View
          key={question.id}
          style={[
            styles.ligne,
            { flexDirection: "row", gap: 10 },
            index > 0 && { borderTopColor: c.trait, borderTopWidth: 1 },
          ]}
        >
          <View
            style={[styles.puce, { backgroundColor: question.est_correcte ? c.pret : c.echec }]}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <Texte style={{ fontSize: 14, lineHeight: 19 }}>{question.enonce}</Texte>
            <Texte ton="petit" style={{ fontSize: 12 }}>
              {question.repondue_at && dateRelative(question.repondue_at)}
              {question.reponse_donnee && ` · « ${question.reponse_donnee} »`}
              {question.est_correcte === false && ` → ${question.reponse_correcte}`}
            </Texte>
            {question.solution_ia && <MentionSolutionIa compacte />}
            {question.feedback_llm && (
              <Texte
                ton="petit"
                style={{ fontSize: 12, lineHeight: 18, backgroundColor: c.bulle, borderRadius: 8, padding: 10 }}
              >
                {question.feedback_llm}
              </Texte>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

const LIBELLES_NATURE: Record<NatureSection, string> = {
  cours: "Cours",
  exercice: "Exercices",
  corrige: "Corrigé",
  autre: "Autre",
};

/**
 * Le plan du document, avec une fiche par partie de cours.
 *
 * Une fiche s'écrit en même temps que les questions de sa partie : elle arrive
 * à mesure que l'élève avance, comme les questions.
 */
export function ListeFiches({ documentId }: { documentId: string }) {
  const c = useCouleurs();
  const { donnees, chargement, erreur, recharger } = useApi<Section[]>(`/documents/${documentId}/sections`);

  if (chargement) return <Chargement lignes={2} />;
  if (erreur) return <Erreur message={erreur} onReessayer={recharger} />;

  // Un sommaire ou une bibliographie n'ont rien à réviser ; un corrigé est lu
  // avec l'exercice qui le précède.
  const sections = (donnees ?? []).filter(
    (section) => section.nature === "cours" || section.nature === "exercice",
  );
  if (!sections.length) {
    return (
      <Vide titre="Pas encore de fiche" detail="Les fiches arrivent dès que ton cours est lu, partie par partie." />
    );
  }

  return (
    <View>
      {sections.map((section, index) => (
        <View
          key={section.index}
          style={[styles.ligne, { gap: 6 }, index > 0 && { borderTopColor: c.trait, borderTopWidth: 1 }]}
        >
          <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
            <Texte style={{ flex: 1, fontFamily: POLICES.moyen, fontSize: 14, lineHeight: 19 }}>
              {section.titre}
            </Texte>
            <View
              style={[
                styles.pastille,
                { backgroundColor: section.nature === "exercice" ? c.bulle : c.pretFond },
              ]}
            >
              <Text
                style={[styles.pastilleTexte, { color: section.nature === "exercice" ? c.encre : c.pret }]}
              >
                {LIBELLES_NATURE[section.nature]}
              </Text>
            </View>
          </View>
          {section.nature === "exercice" ? (
            <Texte ton="petit" style={{ fontSize: 12 }}>
              Ces exercices te sont reposés tels quels dans « Réviser ».
            </Texte>
          ) : section.fiche ? (
            <Fiche texte={section.fiche} />
          ) : (
            <Texte ton="petit" style={{ fontSize: 12 }}>
              La fiche s&apos;écrit quand tu arrives à cette partie.
            </Texte>
          )}
        </View>
      ))}
    </View>
  );
}

/** Le Markdown court d'une fiche : des puces, du gras. */
function Fiche({ texte }: { texte: string }) {
  const lignes = texte
    .split("\n")
    .map((ligne) => ligne.trim())
    .filter(Boolean);
  return (
    <View style={{ gap: 4 }}>
      {lignes.map((ligne, index) => (
        <View key={index} style={{ flexDirection: "row", gap: 8 }}>
          <Texte ton="doux" style={{ fontSize: 14 }}>
            ·
          </Texte>
          <Texte ton="doux" style={{ flex: 1, fontSize: 14 }}>
            {avecGras(ligne.replace(/^[-*•]\s+/, ""))}
          </Texte>
        </View>
      ))}
    </View>
  );
}

function avecGras(ligne: string) {
  return ligne.split(/(\*\*[^*]+\*\*)/g).map((morceau, index) =>
    morceau.startsWith("**") && morceau.endsWith("**") ? (
      <Texte key={index} style={{ fontSize: 14, fontFamily: POLICES.moyen }}>
        {morceau.slice(2, -2)}
      </Texte>
    ) : (
      morceau
    ),
  );
}

type FiltreQuestions = "toutes" | "qcm" | "libre";

const FILTRES: { valeur: FiltreQuestions; libelle: string }[] = [
  { valeur: "toutes", libelle: "Toutes" },
  { valeur: "qcm", libelle: "QCM" },
  { valeur: "libre", libelle: "À rédiger" },
];

/** Toutes les questions tirées du cours, la réponse cachée jusqu'au toucher. */
export function ListeQuestions({ documentId }: { documentId: string }) {
  const c = useCouleurs();
  const { donnees, chargement, erreur, recharger } = useApi<QuestionDuCours[]>(
    `/documents/${documentId}/questions`,
  );
  const [filtre, setFiltre] = useState<FiltreQuestions>("toutes");

  if (chargement) return <Chargement lignes={3} />;
  if (erreur) return <Erreur message={erreur} onReessayer={recharger} />;
  if (!donnees?.length) {
    return (
      <Vide
        titre="Pas encore de question"
        detail="Les questions arrivent partie par partie, à mesure que tu révises ce cours."
      />
    );
  }

  const visibles = donnees.filter((q) => filtre === "toutes" || q.type === filtre);
  const compte = (type: FiltreQuestions) =>
    type === "toutes" ? donnees.length : donnees.filter((q) => q.type === type).length;

  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }} accessibilityLabel="Filtrer les questions">
        {FILTRES.map(({ valeur, libelle }) => {
          const actif = filtre === valeur;
          return (
            <Pressable
              key={valeur}
              accessibilityRole="button"
              accessibilityState={{ selected: actif }}
              onPress={() => setFiltre(valeur)}
              style={[
                styles.filtre,
                actif ? { backgroundColor: c.encre, borderColor: c.encre } : { borderColor: c.trait },
              ]}
            >
              <Text style={[styles.filtreTexte, { color: actif ? c.fond : c.doux }]}>
                {libelle} <Text style={{ opacity: 0.7 }}>{compte(valeur)}</Text>
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={{ gap: 10 }}>
        {visibles.map((question, index) => (
          <CarteQuestion key={question.id} question={question} numero={index + 1} />
        ))}
      </View>
    </View>
  );
}

function CarteQuestion({ question, numero }: { question: QuestionDuCours; numero: number }) {
  const c = useCouleurs();
  const [devoilee, setDevoilee] = useState(false);
  const [indice, setIndice] = useState(false);

  return (
    <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait, gap: 12 }]}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
        <Texte ton="petit" style={{ fontSize: 12, marginTop: 2, fontVariant: ["tabular-nums"] }}>
          {String(numero).padStart(2, "0")}
        </Texte>
        <View style={{ flex: 1, gap: 4 }}>
          <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14, lineHeight: 19 }}>{question.enonce}</Texte>
          <Texte ton="petit" style={{ fontSize: 11, letterSpacing: 0.5, textTransform: "uppercase" }}>
            {question.type === "qcm" ? "QCM" : "À rédiger"}
          </Texte>
        </View>
      </View>

      {question.choix && (
        <View style={{ gap: 6 }}>
          {question.choix.map((choix) => {
            const bonne = devoilee && choix === question.reponse_correcte;
            return (
              <View
                key={choix}
                style={[
                  styles.choix,
                  bonne ? { borderColor: c.pret, backgroundColor: c.pretFond } : { borderColor: c.trait },
                ]}
              >
                <Texte
                  style={{
                    fontSize: 14,
                    fontFamily: bonne ? POLICES.moyen : POLICES.texte,
                    color: bonne ? c.pret : c.encre,
                  }}
                >
                  {choix}
                </Texte>
              </View>
            );
          })}
        </View>
      )}

      {indice && question.indice && !devoilee && (
        <Texte ton="doux" style={{ fontSize: 14, backgroundColor: c.bulle, borderRadius: 8, padding: 10 }}>
          <Texte style={{ fontSize: 14, fontFamily: POLICES.moyen }}>Indice : </Texte>
          {question.indice}
        </Texte>
      )}

      {devoilee && (
        <View style={{ gap: 8, borderTopWidth: 1, borderTopColor: c.trait, paddingTop: 12 }}>
          {question.type === "libre" && (
            <Texte style={{ fontSize: 14 }}>
              <Texte ton="doux" style={{ fontSize: 14 }}>
                La réponse :{" "}
              </Texte>
              <Texte style={{ fontSize: 14, fontFamily: POLICES.moyen }}>{question.reponse_correcte}</Texte>
            </Texte>
          )}
          {question.explication && (
            <Texte ton="doux" style={{ fontSize: 14, lineHeight: 21 }}>
              {question.explication}
            </Texte>
          )}
          {question.solution_ia && <MentionSolutionIa />}
        </View>
      )}

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Bouton
          libelle={devoilee ? "Cacher la réponse" : "Voir la réponse"}
          variante="contour"
          onPress={() => setDevoilee((v) => !v)}
          style={[styles.petitBouton, devoilee && { borderColor: "transparent" }]}
        />
        {question.indice && !devoilee && !indice && (
          <Bouton
            libelle="Un indice ?"
            variante="contour"
            onPress={() => setIndice(true)}
            style={[styles.petitBouton, { borderColor: "transparent" }]}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 14, padding: 16 },
  ligne: { paddingVertical: 12, gap: 4 },
  puce: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  pastille: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  pastilleTexte: { fontFamily: POLICES.moyen, fontSize: 11, lineHeight: 16 },
  filtre: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  filtreTexte: { fontFamily: POLICES.moyen, fontSize: 12 },
  choix: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  petitBouton: { minHeight: 38, borderRadius: 12, paddingHorizontal: 14 },
});
