import type { StatutIngestion, TypeDocument } from "@/types/api";

export const LIBELLES_TYPE: Record<TypeDocument, string> = {
  cours: "Cours",
  examen_passe: "Examen passé",
  question_isolee: "Questions isolées",
};

/** Ce que l'élève lit, et la couleur qui va avec. */
export const ETATS_INGESTION: Record<
  StatutIngestion,
  { libelle: string; ton: "pret" | "cours" | "echec" }
> = {
  en_attente: { libelle: "En attente", ton: "cours" },
  extraction: { libelle: "Lecture", ton: "cours" },
  indexation: { libelle: "Indexation", ton: "cours" },
  generation: { libelle: "Questions en cours", ton: "cours" },
  pret: { libelle: "Prêt", ton: "pret" },
  erreur: { libelle: "À reprendre", ton: "echec" },
};

export const EN_TRAITEMENT: StatutIngestion[] = [
  "en_attente",
  "extraction",
  "indexation",
  "generation",
];

/** Matières proposées au dépôt. L'élève peut toujours en saisir une autre. */
export const MATIERES = [
  "Mathématiques",
  "Physique-Chimie",
  "SVT",
  "Français",
  "Anglais",
  "Espagnol",
  "Allemand",
  "Histoire-Géographie",
  "Philosophie",
  "Économie",
  "Gestion",
  "Comptabilité",
  "Droit",
  "Informatique",
  "Médecine",
  "Éducation civique",
];

export const LIBELLES_SITUATION: Record<import("@/types/api").Situation, string> = {
  eleve: "Élève (collège, lycée)",
  etudiant: "Étudiant",
  professionnel: "En activité",
  autodidacte: "J'apprends seul",
  enseignant: "Enseignant, formateur",
  autre: "Autre",
};

export const LIBELLES_OBJECTIF: Record<import("@/types/api").Objectif, string> = {
  examen: "Réussir un examen",
  concours: "Préparer un concours",
  travail: "Progresser dans mon métier",
  reconversion: "Changer de métier",
  curiosite: "Apprendre pour moi",
  autre: "Autre",
};
