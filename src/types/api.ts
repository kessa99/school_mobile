/** Types du contrat d'API. Voir school_backend/API_REFERENCE.md. */

export type TypeDocument = "cours" | "examen_passe" | "question_isolee";

export type StatutIngestion =
  | "en_attente"
  | "extraction"
  | "indexation"
  | "generation"
  | "pret"
  | "erreur";

export type StatutFlashcard =
  | "en_attente"
  | "envoyee"
  | "repondue_correct"
  | "repondue_incorrect_a_reposer";

export type Role = "eleve" | "admin";

export interface Utilisateur {
  id: string;
  email: string | null;
  nom: string | null;
  role: Role;
  langue: string;
  /** `null` tant que le compte n'est pas relié au bot. */
  telegram_id: number | null;
  created_at: string;
  /** Code ISO à deux lettres ; `null` pour un compte né dans le bot ou par Google. */
  pays: string | null;
  ville: string | null;
  situation: Situation | null;
  domaine: string | null;
  objectif: Objectif | null;
  cgu_version: string | null;
  /** Jamais acceptées, ou acceptées dans une version antérieure. */
  cgu_a_accepter: boolean;
}

export type Situation =
  | "eleve"
  | "etudiant"
  | "professionnel"
  | "autodidacte"
  | "enseignant"
  | "autre";

export type Objectif =
  | "examen"
  | "concours"
  | "travail"
  | "reconversion"
  | "curiosite"
  | "autre";

export interface Profil {
  pays: string | null;
  ville: string | null;
  situation: Situation | null;
  domaine: string | null;
  objectif: Objectif | null;
  cgu_version: string | null;
  cgu_acceptees_at: string | null;
}

export interface LiaisonTelegram {
  code: string;
  lien: string;
  deja_lie: boolean;
}

export interface UtilisateurAdmin {
  id: string;
  email: string | null;
  nom: string | null;
  role: Role;
  telegram_lie: boolean;
  actif: boolean;
  created_at: string;
  nb_documents: number;
  nb_reponses: number;
  nb_a_revoir: number;
}

export interface ListeUtilisateurs {
  total: number;
  utilisateurs: UtilisateurAdmin[];
}

export interface Ingestion {
  statut: StatutIngestion;
  progression: number;
  message_erreur: string | null;
  started_at: string | null;
  finished_at: string | null;
}

export interface Document {
  id: string;
  titre: string;
  type: TypeDocument;
  matiere: string | null;
  nb_pages: number | null;
  created_at: string;
  ingestion: Ingestion | null;
  nb_repondues: number;
  nb_a_revoir: number;
  /** Un fichier existe : sa première page peut servir de couverture. */
  a_une_miniature: boolean;
}

export interface DocumentDetail extends Document {
  nb_chunks: number;
  nb_questions: number;
  /** Questions d'épreuve écartées faute de source vérifiable. Jamais envoyées. */
  nb_sans_reponse: number;
  /** `null` tant qu'aucune réponse n'a été donnée : zéro serait un mensonge. */
  taux_reussite: number | null;
}

export interface QuestionSansReponse {
  id: string;
  enonce: string;
}

export interface QuestionARevoir {
  id: string;
  enonce: string;
  nb_essais: number;
  prochaine_revision: string;
  statut: StatutFlashcard;
}

export interface QuestionHistorique {
  id: string;
  enonce: string;
  reponse_donnee: string | null;
  reponse_correcte: string;
  est_correcte: boolean | null;
  feedback_llm: string | null;
  repondue_at: string | null;
  /** La référence vient du modèle, faute de corrigé dans le document. */
  solution_ia: boolean;
}

/** Une question tirée du cours ; la réponse est dévoilée à la demande. */
export interface QuestionDuCours {
  id: string;
  type: "qcm" | "libre";
  enonce: string;
  choix: string[] | null;
  reponse_correcte: string;
  explication: string | null;
  indice: string | null;
  difficulte: number;
  solution_ia: boolean;
}

/** Ce qu'est une section, décidé à l'ingestion. */
export type NatureSection = "cours" | "exercice" | "corrige" | "autre";

export interface Section {
  index: number;
  titre: string;
  chemin: string | null;
  nature: NatureSection;
  /** Markdown court ; `null` tant que la section n'a pas été générée. */
  fiche: string | null;
}

export interface ReponseRecente {
  flashcard_id: string;
  enonce: string;
  reponse_donnee: string;
  reponse_correcte: string;
  est_correcte: boolean;
  created_at: string;
}

export interface Explication {
  id: string;
  question: string;
  reponse: string;
  /** « flashcard » : demandée sous une correction · « document » : question libre · « relance » : suite d'un fil. */
  source: string;
  document_id: string | null;
  created_at: string;
}

export interface ErreurCopie {
  fragment: string;
  type: string;
  correction: string;
  explication: string;
  /** Position dans le texte transcrit — `null` si le fragment n'a pas été retrouvé. */
  position: number | null;
}

/** `en_cours` tant que la correction tourne en arrière-plan, une dizaine de secondes. */
export type StatutCopie = "en_cours" | "corrigee" | "illisible" | "echec";

export interface Correction {
  id: string;
  statut: StatutCopie;
  texte_extrait: string;
  nb_mots: number;
  erreurs: ErreurCopie[];
  appreciation: string | null;
  note_globale: number | null;
  created_at: string;
}

export interface CopieResume {
  id: string;
  statut: StatutCopie;
  nb_mots: number;
  nb_erreurs: number;
  note_globale: number | null;
  created_at: string;
}

export interface ListeCopies {
  moyenne: number | null;
  copies: CopieResume[];
}

export interface Configuration {
  /** Ignoré depuis `envois_par_jour`. */
  intervalle_heures: number;
  /** Envois répartis régulièrement de `heure_debut` à `heure_fin`. */
  envois_par_jour: number;
  /** `aleatoire` : d'autres heures chaque jour, dans la même plage. */
  mode_envoi: "regulier" | "aleatoire";
  /** Notifications du navigateur, par type. */
  notif_questions: boolean;
  notif_cours: boolean;
  notif_copies: boolean;
  nb_questions_par_envoi: number;
  heure_debut: number;
  heure_fin: number;
  jours_pause: number[];
  fuseau: string;
  actif: boolean;
  dernier_envoi_at: string | null;
}

export interface CompteursDocuments {
  total: number;
  prets: number;
  en_traitement: number;
  en_erreur: number;
}

export interface Apercu {
  taux_reussite: number | null;
  delta_taux_30j: number | null;
  nb_reponses: number;
  nb_a_revoir: number;
  serie_jours: number;
  documents: CompteursDocuments;
}

export interface JourActivite {
  date: string;
  nb_reponses: number;
  nb_correctes: number;
}

export interface Activite {
  jours: JourActivite[];
  total: number;
}

export interface Accueil {
  overview: Apercu;
  activite: Activite;
  dernieres_reponses: ReponseRecente[];
}

// ------------------------------------------------------------------ réviser

/** La question à laquelle répondre. La bonne réponse n'y figure jamais. */
export interface QuestionServie {
  flashcard_id: string;
  document_id: string;
  titre_document: string;
  type: "qcm" | "libre";
  enonce: string;
  /** `null` pour une question à rédiger. */
  choix: string[] | null;
  /** 0 : première fois que la question est posée. */
  nb_essais: number;
  /** `GET /revision/{id}/indice` le donne, sans token. */
  a_un_indice: boolean;
}

export interface Verdict {
  est_correcte: boolean;
  reponse_donnee: string;
  /** Seulement sur une erreur : sur une réponse juste, l'élève l'a déjà. */
  reponse_attendue: string | null;
  feedback: string | null;
  revient_dans_jours: number;
  tokens: number;
  /** La référence vient du modèle, faute de corrigé : elle peut être fausse. */
  solution_ia: boolean;
}

/** Une explication qui vient d'être demandée. */
export interface ExplicationProduite {
  /** Faux quand les cours ne disent rien du sujet : on le dit plutôt que d'inventer. */
  trouvee: boolean;
  reponse: string | null;
  poursuit_un_fil: boolean;
  tokens: number;
  /** D'où vient la réponse dans le cours, quand elle en vient. */
  source: string | null;
  page: number | null;
  /** Relances encore possibles sur ce fil ; 0 : la prochaine question en ouvre un neuf. */
  relances_restantes: number;
}
