import { Redirect, Stack } from "expo-router";

import { useSession } from "@/lib/session";

/** Connexion et inscription : déjà connecté, on file aux révisions. */
export default function LayoutAuth() {
  const { etat } = useSession();
  if (etat === "connecte") return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
