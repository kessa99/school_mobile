/**
 * Pays, en code ISO 3166-1 alpha-2 — la liste que l'API accepte.
 *
 * Les noms des pays en tête sont écrits ici : le moteur JavaScript d'Android
 * ne connaît pas toujours `Intl.DisplayNames`. Les autres l'utilisent quand il
 * existe, et retombent sur le code sinon.
 */

const CODES = `AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL
BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV
CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD
GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM
IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK
LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW
MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR
PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS
ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY
UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW`.split(/\s+/);

/** Les pays où le produit est le plus attendu passent en tête de liste. */
const EN_TETE: Record<string, string> = {
  TG: "Togo",
  BJ: "Bénin",
  CI: "Côte d’Ivoire",
  SN: "Sénégal",
  BF: "Burkina Faso",
  CM: "Cameroun",
  ML: "Mali",
  NE: "Niger",
  GN: "Guinée",
  GA: "Gabon",
  CD: "Congo-Kinshasa",
  CG: "Congo-Brazzaville",
  FR: "France",
  BE: "Belgique",
  CA: "Canada",
};

let noms: Intl.DisplayNames | null = null;
try {
  noms = new Intl.DisplayNames(["fr"], { type: "region" });
} catch {
  noms = null;
}

export function nomDuPays(code: string): string {
  if (EN_TETE[code]) return EN_TETE[code];
  try {
    return noms?.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Le drapeau, par les deux lettres du code en symboles régionaux Unicode. */
export function drapeau(code: string): string {
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export interface Pays {
  code: string;
  nom: string;
}

export const PAYS: Pays[] = [
  ...Object.keys(EN_TETE).map((code) => ({ code, nom: nomDuPays(code) })),
  ...CODES.filter((code) => !EN_TETE[code])
    .map((code) => ({ code, nom: nomDuPays(code) }))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
];
