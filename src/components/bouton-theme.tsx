import { Monitor, Moon, Sun } from "lucide-react-native";
import { Pressable } from "react-native";

import { choisirTheme, useTheme, type Theme } from "@/lib/apparence";
import { useCouleurs } from "@/lib/theme";

const ORDRE: Theme[] = ["light", "dark", "system"];
const LIBELLES: Record<Theme, string> = {
  light: "Mode clair",
  dark: "Mode nuit",
  system: "Comme l'appareil",
};

/**
 * Un bouton qui passe de clair à nuit, puis au réglage de l'appareil (comme sur
 * le web). Bien visible, dans le coin : on voit l'éclipse du filigrane basculer.
 */
export function BoutonTheme() {
  const c = useCouleurs();
  const actuel = useTheme();
  const suivant = ORDRE[(ORDRE.indexOf(actuel) + 1) % ORDRE.length];
  const Icone = actuel === "dark" ? Moon : actuel === "light" ? Sun : Monitor;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${LIBELLES[actuel]}. Passer en : ${LIBELLES[suivant].toLowerCase()}`}
      hitSlop={8}
      onPress={() => choisirTheme(suivant)}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: c.trait,
        backgroundColor: pressed ? c.bulle : c.carte,
        shadowColor: "#16141F",
        shadowOpacity: 0.08,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 2,
      })}
    >
      <Icone size={20} color={c.encre} />
    </Pressable>
  );
}
