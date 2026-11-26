import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { EN_TRAITEMENT } from "@/lib/labels";
import type { Ingestion } from "@/types/api";

const INTERVALLE = 5_000;

/**
 * Suit le traitement d'un document tant qu'il n'est pas terminé.
 *
 * L'interrogation s'arrête d'elle-même à `pret` ou `erreur` : laisser tourner
 * une boucle sur une page ouverte toute la journée n'apporte rien.
 */
export function useIngestion(documentId: string, initial: Ingestion | null) {
  const [ingestion, setIngestion] = useState<Ingestion | null>(initial);

  const enCours = ingestion !== null && EN_TRAITEMENT.includes(ingestion.statut);

  useEffect(() => {
    if (!enCours) return;

    let vivant = true;
    const minuterie = setInterval(() => {
      api
        .get<Ingestion>(`/documents/${documentId}/ingestion`)
        .then((etat) => {
          if (vivant) setIngestion(etat);
        })
        .catch(() => {
          /* Un accroc réseau ne doit pas casser la page : on retentera. */
        });
    }, INTERVALLE);

    return () => {
      vivant = false;
      clearInterval(minuterie);
    };
  }, [documentId, enCours]);

  return { ingestion, enCours };
}
