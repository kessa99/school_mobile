import type { ErreurCopie } from "@/types/api";

export const LIBELLES_ERREUR: Record<string, string> = {
  orthographe: "orthographe",
  grammaire: "grammaire",
  conjugaison: "conjugaison",
  syntaxe: "syntaxe",
  ponctuation: "ponctuation",
  coherence: "cohérence",
};

export interface Segment {
  texte: string;
  erreur?: ErreurCopie;
}

/**
 * Découpe le texte transcrit en segments, ceux fautifs étant repérés.
 *
 * Les positions viennent du serveur, qui les a retrouvées dans le texte — le
 * modèle, lui, compte mal les caractères. Une erreur sans position est ignorée
 * ici : elle reste listée en dessous.
 */
export function segmenter(texte: string, erreurs: ErreurCopie[]): Segment[] {
  const situees = erreurs
    .filter((e) => e.position !== null)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const segments: Segment[] = [];
  let curseur = 0;

  for (const erreur of situees) {
    const debut = erreur.position ?? 0;
    if (debut < curseur) continue; // chevauchement : on garde la première
    if (debut > curseur) segments.push({ texte: texte.slice(curseur, debut) });
    segments.push({ texte: texte.slice(debut, debut + erreur.fragment.length), erreur });
    curseur = debut + erreur.fragment.length;
  }

  if (curseur < texte.length) segments.push({ texte: texte.slice(curseur) });
  return segments;
}
