/**
 * Le client de l'API FastAPI (school_backend), la même que le tableau de bord.
 *
 * Pas de cookie sur mobile : le jeton de session vit dans le trousseau du
 * téléphone, et part en `Authorization: Bearer`. `X-Client: mobile` dit au
 * serveur, à la connexion, de rendre ce jeton dans la réponse.
 */

import { lireJeton } from "./jeton";

export const BASE = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8010/api/v1";

export class ErreurApi extends Error {
  constructor(
    public statut: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

interface Enveloppe<T> {
  success: boolean;
  data: T;
  message: string | null;
  code?: string;
  details?: unknown;
}

const MESSAGE_RESEAU = "Impossible de joindre le serveur. Vérifie ta connexion et réessaie.";

/** Appelée quand le serveur ne reconnaît plus le jeton : la session tombe. */
let surSessionExpiree: (() => void) | null = null;
export function quandSessionExpire(rappel: (() => void) | null) {
  surSessionExpiree = rappel;
}

async function requete<T>(chemin: string, options: RequestInit = {}): Promise<T> {
  const jeton = await lireJeton();
  let reponse: Response;
  try {
    reponse = await fetch(`${BASE}${chemin}`, {
      ...options,
      headers: {
        "X-Client": "mobile",
        ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ErreurApi(0, "reseau", MESSAGE_RESEAU);
  }

  const corps = (await reponse.json().catch(() => null)) as Enveloppe<T> | null;
  if (!reponse.ok || corps?.success === false) {
    if (reponse.status === 401 && jeton) surSessionExpiree?.();
    throw new ErreurApi(
      reponse.status,
      corps?.code ?? "erreur",
      corps?.message ?? "Une erreur est survenue.",
      corps?.details,
    );
  }
  return (corps?.data ?? null) as T;
}

export const api = {
  get: <T>(chemin: string) => requete<T>(chemin),
  post: <T>(chemin: string, corps?: unknown) =>
    requete<T>(chemin, {
      method: "POST",
      body: corps === undefined ? undefined : JSON.stringify(corps),
    }),
  put: <T>(chemin: string, corps: unknown) =>
    requete<T>(chemin, { method: "PUT", body: JSON.stringify(corps) }),
  envoyerFichier: <T>(chemin: string, donnees: FormData) =>
    requete<T>(chemin, { method: "POST", body: donnees }),
};
