/**
 * Les chemins des écrans de cours, typés pour le routeur.
 *
 * Les types des routes (`.expo/types/router.d.ts`) ne sont régénérés qu'au
 * lancement d'`expo start` : tant qu'ils datent d'avant ces écrans, ils ne les
 * connaissent pas. Le transtypage, fait ici une fois, reste juste ensuite.
 */

import type { Href } from "expo-router";

export const routes = {
  nouveauCours: "/cours/nouveau" as Href,
  cours: (id: string) => `/cours/${id}` as Href,
  reviser: "/reviser" as Href,
};
