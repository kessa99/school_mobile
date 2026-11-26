import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { BookOpen, CircleUserRound, Layers, MessageCircle } from "lucide-react-native";

import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";

/** Quatre onglets : ce qu'on fait chaque jour d'abord, le reste ensuite. */
export default function LayoutApp() {
  const c = useCouleurs();
  const { etat } = useSession();
  // La session tombe (déconnexion, jeton expiré) : retour à la connexion.
  if (etat !== "connecte") return <Redirect href="/connexion" />;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Le clavier monte : la barre d'onglets s'efface pour laisser la place.
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: c.eclat,
        tabBarInactiveTintColor: c.discret,
        tabBarStyle: { backgroundColor: c.fond, borderTopColor: c.trait },
        tabBarLabelStyle: { fontFamily: POLICES.moyen, fontSize: 12 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Réviser", tabBarIcon: ({ color, size }) => <Layers color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="prof"
        options={{ title: "Prof", tabBarIcon: ({ color, size }) => <MessageCircle color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="cours"
        options={{ title: "Mes cours", tabBarIcon: ({ color, size }) => <BookOpen color={color} size={size} /> }}
      />
      <Tabs.Screen
        name="moi"
        options={{ title: "Moi", tabBarIcon: ({ color, size }) => <CircleUserRound color={color} size={size} /> }}
      />
    </Tabs>
  );
}
