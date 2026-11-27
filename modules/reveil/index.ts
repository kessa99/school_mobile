/**
 * La question par-dessus l'app en cours (Android) : un module natif du
 * projet, dans modules/reveil/android. Absent ailleurs (iPhone, aperçu web,
 * Expo Go) : chaque fonction ne fait alors rien.
 */

import { requireOptionalNativeModule } from "expo";

interface ModuleReveil {
  afficher(donnees: string, jeton: string, base: string): void;
  fermer(): void;
  peutSuperposer(): boolean;
  ouvrirReglageSuperposition(): void;
}

const Natif = requireOptionalNativeModule<ModuleReveil>("Reveil");

export const reveilDisponible = Natif !== null;

/** Ce qu'il faut pour répondre dans la fenêtre, sans ouvrir l'app. */
export interface DonneesReveil {
  flashcard_id: string;
  enonce: string;
  choix: string[] | null;
  titre_document: string;
  titre?: string;
}

/** `jeton` et `base` : la fenêtre envoie elle-même la réponse à l'API. */
export function afficher(donnees: DonneesReveil, jeton: string, base: string): void {
  Natif?.afficher(JSON.stringify(donnees), jeton, base);
}

export function fermer(): void {
  Natif?.fermer();
}

export function peutSuperposer(): boolean {
  return Natif?.peutSuperposer() ?? false;
}

export function ouvrirReglageSuperposition(): void {
  Natif?.ouvrirReglageSuperposition();
}
