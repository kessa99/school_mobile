import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, View } from "react-native";

import { useCouleurs } from "@/lib/theme";

import { Texte } from "./ui";

/** L'en-tête d'un écran ouvert par-dessus les onglets : retour, et le titre. */
export function EnteteRetour({ titre }: { titre: string }) {
  const c = useCouleurs();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Retour"
        hitSlop={10}
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
      >
        <ChevronLeft size={24} color={c.encre} />
      </Pressable>
      <Texte ton="titre" style={{ fontSize: 20, lineHeight: 26 }}>
        {titre}
      </Texte>
    </View>
  );
}
