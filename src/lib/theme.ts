/**
 * La charte Éclipse, reprise du tableau de bord web (school_front, globals.css).
 *
 * Le fond crème du jour vient des maquettes Claude Design : sur un écran de
 * téléphone, il fatigue moins que le blanc pur.
 */

import { useColorScheme } from "react-native";

export const COULEURS = {
  clair: {
    fond: "#FBF8F3",
    carte: "#FFFFFF",
    encre: "#16141F",
    doux: "#5E5868",
    discret: "#7A7484",
    trait: "#E4DED3",
    bulle: "#EFE9DF",
    eclat: "#FF5A2C",
    eclatFond: "#FFF1E8",
    eclatTexte: "#8A3A1A",
    soleil: "#FFC53D",
    pret: "#0E7C55",
    pretFond: "#E6F5EF",
    echec: "#D92D20",
    echecFond: "#FDECEA",
    attention: "#8A5A00",
    attentionFond: "#FDF4E3",
  },
  sombre: {
    fond: "#100E16",
    carte: "#191723",
    encre: "#F7F5F2",
    doux: "#A29DAE",
    discret: "#8A8596",
    trait: "#2E2A3C",
    bulle: "#232030",
    eclat: "#FF7A52",
    eclatFond: "#2A1A17",
    eclatTexte: "#FFB59E",
    soleil: "#FFC53D",
    pret: "#3CCB8F",
    pretFond: "#11271F",
    echec: "#FF6B5E",
    echecFond: "#2C1414",
    attention: "#F2B544",
    attentionFond: "#2B2210",
  },
} as const;

export type Couleurs = { [K in keyof typeof COULEURS.clair]: string };

/** Les couleurs du thème du téléphone (clair ou sombre). */
export function useCouleurs(): Couleurs {
  return useColorScheme() === "dark" ? COULEURS.sombre : COULEURS.clair;
}

/** Noms des polices chargées dans le layout racine. */
export const POLICES = {
  titre: "BricolageGrotesque_800ExtraBold",
  texte: "Inter_400Regular",
  moyen: "Inter_500Medium",
  gras: "Inter_600SemiBold",
} as const;

export const MARQUE = "Mes révisions";
