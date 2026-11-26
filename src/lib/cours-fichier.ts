/**
 * Les fichiers servis par l'API pour un cours : sa miniature, le fichier déposé.
 *
 * Le web passe par `fetch` + cookie ; ici le jeton part en
 * `Authorization: Bearer`, et le fichier est rangé dans le cache du téléphone
 * avant d'être ouvert (l'aperçu web garde l'URL locale `blob:`).
 */

import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { BASE } from "./api";
import { lireJeton } from "./jeton";

export function entetes(jeton: string | null): Record<string, string> {
  return { "X-Client": "mobile", ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}) };
}

/** Le jeton de session, lu une fois : `undefined` tant qu'il n'est pas lu. */
export function useJeton(): string | null | undefined {
  const [jeton, setJeton] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let vivant = true;
    lireJeton().then((lu) => vivant && setJeton(lu));
    return () => {
      vivant = false;
    };
  }, []);
  return jeton;
}

export interface FichierLocal {
  uri: string;
  type: string;
}

/** Le fichier déposé, en local avec son type. `null` s'il manque. */
export async function chargerFichier(documentId: string): Promise<FichierLocal | null> {
  const url = `${BASE}/documents/${documentId}/fichier`;
  try {
    const jeton = await lireJeton();
    if (Platform.OS === "web") {
      const reponse = await fetch(url, { headers: entetes(jeton) });
      if (!reponse.ok) return null;
      const contenu = await reponse.blob();
      return { uri: URL.createObjectURL(contenu), type: contenu.type };
    }
    const dossier = new Directory(Paths.cache, "cours", documentId);
    dossier.create({ intermediates: true, idempotent: true });
    // Le nom vient de la réponse : son extension suit le type servi.
    const fichier = await File.downloadFileAsync(url, dossier, {
      headers: entetes(jeton),
      idempotent: true,
    });
    const type =
      fichier.type || (fichier.extension.toLowerCase() === ".pdf" ? "application/pdf" : "image/jpeg");
    return { uri: fichier.uri, type };
  } catch {
    return null;
  }
}

/** « Ouvrir en grand » : l'aperçu du téléphone, à défaut le partage. */
export async function ouvrirFichier(fichier: FichierLocal, titre: string): Promise<void> {
  if (Platform.OS === "web") {
    window.open(fichier.uri, "_blank", "noopener");
    return;
  }
  const local = new File(fichier.uri);
  try {
    if (await local.canPreview({ mimeType: fichier.type })) {
      await local.preview({ title: titre, mimeType: fichier.type });
      return;
    }
  } catch {
    // Pas d'aperçu possible : le partage prend le relais.
  }
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fichier.uri, { mimeType: fichier.type, dialogTitle: titre });
  }
}
