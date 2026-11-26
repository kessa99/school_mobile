/**
 * Une pièce choisie sur le téléphone (photo, PDF), prête à partir en
 * multipart vers l'API — le pendant du `File` du navigateur côté web.
 */

import { Platform } from "react-native";

export interface Piece {
  uri: string;
  nom: string;
  type: string;
  /** En octets, quand le sélecteur la donne. */
  taille?: number;
  /** Aperçu web : le sélecteur rend directement un `File`. */
  fichier?: File;
}

export async function joindre(donnees: FormData, cle: string, piece: Piece): Promise<void> {
  if (Platform.OS === "web") {
    const blob = piece.fichier ?? (await (await fetch(piece.uri)).blob());
    donnees.append(cle, blob, piece.nom);
    return;
  }
  // React Native lit le fichier lui-même à partir de son URI.
  donnees.append(cle, { uri: piece.uri, name: piece.nom, type: piece.type } as unknown as Blob);
}
