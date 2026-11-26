/**
 * La session de l'élève : le jeton du trousseau, et le profil qu'il ouvre.
 *
 * Au lancement, on relit le jeton et on demande `/auth/me` : un jeton expiré ou
 * révoqué renvoie l'élève à la connexion, sans écran cassé entre les deux.
 */

import { createContext, useCallback, useContext, useEffect, useState } from "react";

import type { Utilisateur } from "@/types/api";

import { api, quandSessionExpire } from "./api";
import { effacerJeton, ecrireJeton, lireJeton } from "./jeton";

type Etat = "chargement" | "invite" | "connecte";

interface Session {
  etat: Etat;
  utilisateur: Utilisateur | null;
  connecter: (email: string, motDePasse: string) => Promise<void>;
  inscrire: (donnees: {
    email: string;
    mot_de_passe: string;
    nom?: string;
    pays: string;
    accepte_cgu: boolean;
  }) => Promise<void>;
  deconnecter: () => Promise<void>;
  /** Le lien magique envoyé par le bot (`/suivi`). */
  ouvrirAvecLien: (token: string) => Promise<void>;
  /** Le jeton d'identité rendu par Google. */
  connecterGoogle: (credential: string) => Promise<void>;
}

interface SessionOuverte {
  utilisateur: Utilisateur;
  jeton: string;
}

const Contexte = createContext<Session | null>(null);

export function FournisseurSession({ children }: { children: React.ReactNode }) {
  const [etat, setEtat] = useState<Etat>("chargement");
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(null);

  const fermer = useCallback(async () => {
    // Le serveur efface son cookie ; sur mobile il n'y en a pas, mais l'appel
    // garde le même contrat que le web. Hors ligne, on se déconnecte quand même.
    await api.post("/auth/logout").catch(() => undefined);
    await effacerJeton();
    setUtilisateur(null);
    setEtat("invite");
  }, []);

  useEffect(() => {
    quandSessionExpire(() => void fermer());
    let vivant = true;
    lireJeton()
      .then((jeton) => (jeton ? api.get<Utilisateur>("/auth/me") : null))
      .then((profil) => {
        if (!vivant) return;
        setUtilisateur(profil);
        setEtat(profil ? "connecte" : "invite");
      })
      .catch(() => vivant && setEtat("invite"));
    return () => {
      vivant = false;
      quandSessionExpire(null);
    };
  }, [fermer]);

  async function ouvrir(session: SessionOuverte) {
    await ecrireJeton(session.jeton);
    setUtilisateur(session.utilisateur);
    setEtat("connecte");
  }

  const valeur: Session = {
    etat,
    utilisateur,
    connecter: async (email, motDePasse) =>
      ouvrir(
        await api.post<SessionOuverte>("/auth/login", { email, mot_de_passe: motDePasse }),
      ),
    inscrire: async (donnees) => ouvrir(await api.post<SessionOuverte>("/auth/register", donnees)),
    deconnecter: fermer,
    ouvrirAvecLien: async (token) =>
      ouvrir(await api.post<SessionOuverte>("/auth/session", { token })),
    connecterGoogle: async (credential) =>
      ouvrir(await api.post<SessionOuverte>("/auth/google", { credential })),
  };

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useSession(): Session {
  const session = useContext(Contexte);
  if (!session) throw new Error("useSession hors de FournisseurSession");
  return session;
}
