import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Bouton, Texte } from "@/components/ui";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";

/**
 * Échange le lien magique du bot contre une session — portage de
 * school_front/src/app/auth/[token]/echange.tsx. L'app s'ouvre sur
 * `mesrevisions://auth/<jeton>`.
 */
export default function EchangeJeton() {
  const c = useCouleurs();
  const { token } = useLocalSearchParams<{ token: string }>();
  const { ouvrirAvecLien } = useSession();
  const [echec, setEchec] = useState<string | null>(null);

  useEffect(() => {
    ouvrirAvecLien(token)
      .then(() => router.replace("/"))
      .catch(() => setEchec("Ce lien a expiré, ou il a déjà été utilisé sur un autre appareil."));
    // Un seul échange par lien : il ne sert qu'une fois.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond, justifyContent: "center", padding: 20 }}>
      {!echec ? (
        <Texte ton="doux" style={{ textAlign: "center" }}>
          Ouverture de ta session…
        </Texte>
      ) : (
        <View style={{ gap: 16 }}>
          <Texte ton="titre" style={{ fontSize: 22 }}>
            Lien expiré
          </Texte>
          <View style={{ borderWidth: 1, borderColor: c.trait, backgroundColor: c.carte, borderRadius: 16, padding: 16, gap: 10 }}>
            <Texte ton="doux" style={{ fontSize: 14 }}>
              {echec}
            </Texte>
            <Texte style={{ fontSize: 14 }}>
              Renvoie <Texte style={{ fontSize: 14, fontFamily: POLICES.moyen }}>/suivi</Texte> au bot pour en
              recevoir un nouveau.
            </Texte>
          </View>
          <Bouton variante="contour" libelle="Comment faire" onPress={() => router.replace("/connexion")} />
        </View>
      )}
    </SafeAreaView>
  );
}
