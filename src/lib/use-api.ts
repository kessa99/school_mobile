/**
 * Charge une ressource et gère les trois états qu'un écran doit afficher —
 * pendant de school_front/src/lib/use-api.ts.
 *
 * Le hook prend un **chemin**, pas une fonction : l'identité d'une fonction
 * change à chaque rendu, ce qui relancerait la requête en boucle. Passer `null`
 * diffère l'appel, tant qu'un paramètre manque. Une session expirée est gérée
 * par le client d'API (retour à la connexion), pas ici.
 */

import { useEffect, useState } from "react";

import { api } from "./api";

interface Etat<T> {
  donnees: T | null;
  chargement: boolean;
  erreur: string | null;
  recharger: () => void;
}

export function useApi<T>(chemin: string | null): Etat<T> {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState<string | null>(null);
  const [compteur, setCompteur] = useState(0);

  useEffect(() => {
    if (chemin === null) return;
    let vivant = true;
    api
      .get<T>(chemin)
      .then((resultat) => {
        if (!vivant) return;
        setDonnees(resultat);
        setErreur(null);
        setChargement(false);
      })
      .catch((exception) => {
        if (!vivant) return;
        setErreur((exception as Error).message);
        setChargement(false);
      });
    return () => {
      vivant = false;
    };
  }, [chemin, compteur]);

  return { donnees, chargement, erreur, recharger: () => setCompteur((n) => n + 1) };
}
