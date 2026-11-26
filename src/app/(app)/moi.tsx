import { View } from "react-native";

import { Ecran } from "@/components/ecran";
import { Bouton, Texte } from "@/components/ui";
import { nomDuPays } from "@/lib/pays";
import { useSession } from "@/lib/session";
import { useCouleurs } from "@/lib/theme";

export default function Moi() {
  const c = useCouleurs();
  const { utilisateur, deconnecter } = useSession();
  return (
    <Ecran titre="Moi">
      <View style={{ padding: 20, gap: 24 }}>
        <View style={{ backgroundColor: c.carte, borderColor: c.trait, borderWidth: 1, borderRadius: 18, padding: 18, gap: 4 }}>
          <Texte ton="fort" style={{ fontSize: 18 }}>
            {utilisateur?.nom ?? "Sans nom"}
          </Texte>
          {utilisateur?.email && <Texte ton="doux">{utilisateur.email}</Texte>}
          {utilisateur?.pays && <Texte ton="petit">{nomDuPays(utilisateur.pays)}</Texte>}
        </View>
        <Bouton libelle="Se déconnecter" variante="contour" onPress={deconnecter} />
      </View>
    </Ecran>
  );
}
