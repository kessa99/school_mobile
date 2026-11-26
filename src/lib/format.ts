/** Mise en forme des dates, taux et tailles, en français et dans le fuseau du navigateur. */

const JOUR = 86_400_000;

export function pourcentage(valeur: number | null, defaut = "n.d."): string {
  if (valeur === null) return defaut;
  return `${Math.round(valeur * 100)} %`;
}

export function delta(valeur: number | null): string | null {
  if (valeur === null || Math.abs(valeur) < 0.005) return null;
  const points = Math.round(valeur * 100);
  return `${points > 0 ? "↑" : "↓"} ${Math.abs(points)} pts`;
}

export function taille(octets: number): string {
  if (octets < 1024) return `${octets} o`;
  if (octets < 1024 * 1024) return `${Math.round(octets / 1024)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`;
}

function joursEntre(a: Date, b: Date): number {
  const jourA = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const jourB = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  return Math.round((jourA - jourB) / JOUR);
}

/** « hier 18:22 », « il y a 3 jours », « 12/08 » : jamais un horodatage brut. */
export function dateRelative(iso: string): string {
  const date = new Date(iso);
  const ecart = joursEntre(date, new Date());
  const heure = date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (ecart === 0) return `aujourd'hui ${heure}`;
  if (ecart === -1) return `hier ${heure}`;
  if (ecart === -2) return `avant-hier ${heure}`;
  if (ecart > -7 && ecart < 0) return `il y a ${-ecart} jours`;
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });
}

/** « revient demain », « revient dans 3 jours » : côté élève, pas côté machine. */
export function prochaineRevision(iso: string): string {
  const ecart = joursEntre(new Date(iso), new Date());
  if (ecart <= 0) return "à revoir maintenant";
  if (ecart === 1) return "revient demain";
  return `revient dans ${ecart} jours`;
}

export function dateCourte(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
  });
}

export function jourDeLaSemaine(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "short",
  });
}

export function pluriel(nombre: number, singulier: string, pluriel?: string): string {
  const mot = nombre > 1 ? (pluriel ?? `${singulier}s`) : singulier;
  return `${nombre} ${mot}`;
}
