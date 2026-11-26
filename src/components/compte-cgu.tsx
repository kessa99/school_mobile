/**
 * La porte d'entrée : ce qu'un compte doit renseigner avant d'entrer —
 * portage de `PorteDEntree` (school_front/src/components/session.tsx) et de
 * school_front/src/components/case-cgu.tsx.
 *
 * Même règle que le web : les conditions en vigueur pas encore acceptées, ou
 * pas de pays (compte né du bot ou de Google). Le reste du profil attend la
 * page Profil : on ne retient personne ici.
 */

import { router, type Href } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ErreurApi, api } from "@/lib/api";
import { VERSION_CGU } from "@/lib/legal";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { Utilisateur } from "@/types/api";

import { ChoixPays } from "./choix-pays";
import { Eclat } from "./eclat";
import { Bouton, Texte } from "./ui";

/** Ce que le web vérifie avant d'ouvrir le tableau de bord. */
function doitPasserLaPorte(utilisateur: Utilisateur): boolean {
  return utilisateur.cgu_a_accepter || !utilisateur.pays;
}

/**
 * Rend `children`, ou la porte d'entrée tant que le compte connecté n'a pas
 * accepté les conditions en vigueur ou renseigné son pays.
 *
 * La session mobile ne se met pas à jour d'elle-même : le profil relu après
 * l'acceptation est gardé ici, par compte, pour laisser entrer sans relancer
 * l'application.
 */
export function GardeCgu({ children }: { children: React.ReactNode }) {
  const { utilisateur } = useSession();
  const [pret, setPret] = useState<Utilisateur | null>(null);

  if (!utilisateur) return <>{children}</>;
  const actuel = pret?.id === utilisateur.id ? pret : utilisateur;
  if (!doitPasserLaPorte(actuel)) return <>{children}</>;
  return <PorteDEntree key={utilisateur.id} utilisateur={actuel} onPret={setPret} />;
}

function PorteDEntree({
  utilisateur,
  onPret,
}: {
  utilisateur: Utilisateur;
  onPret: (utilisateur: Utilisateur) => void;
}) {
  const c = useCouleurs();
  const [pays, setPays] = useState<string | null>(utilisateur.pays);
  const [cgu, setCgu] = useState(!utilisateur.cgu_a_accepter);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const nouvelles = utilisateur.cgu_version !== null && utilisateur.cgu_a_accepter;

  async function continuer() {
    if (!pays || !cgu) return;
    setEnvoi(true);
    setErreur(null);
    try {
      if (!utilisateur.pays) await api.put("/profil", { pays });
      if (utilisateur.cgu_a_accepter) {
        await api.post("/profil/cgu", { version: VERSION_CGU });
      }
      onPret(await api.get<Utilisateur>("/auth/me"));
    } catch (exception) {
      setEnvoi(false);
      setErreur(exception instanceof ErreurApi ? exception.message : "Une erreur est survenue.");
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 12 }}>
          <Eclat taille={24} />
          <Texte ton="titre">{nouvelles ? "Nos conditions ont changé" : "Avant de commencer"}</Texte>
          <Texte ton="doux" style={{ fontSize: 14 }}>
            {nouvelles
              ? "Prends un instant pour les relire : elles s'appliquent à partir d'aujourd'hui."
              : "Deux choses, et tu retrouves tes révisions."}
          </Texte>
        </View>
        <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }]}>
          {!utilisateur.pays && <ChoixPays valeur={pays} onChange={setPays} />}
          {utilisateur.cgu_a_accepter && <CaseCgu coche={cgu} onChange={setCgu} />}
          {erreur && (
            <Texte ton="petit" accessibilityRole="alert" style={{ color: c.echec, fontSize: 14 }}>
              {erreur}
            </Texte>
          )}
          <Bouton
            libelle={envoi ? "Un instant…" : "Continuer"}
            onPress={continuer}
            disabled={!pays || !cgu || envoi}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** L'acceptation des conditions : une vraie case, jamais cochée d'office. */
export function CaseCgu({ coche, onChange }: { coche: boolean; onChange: (coche: boolean) => void }) {
  const c = useCouleurs();
  const lien = { fontFamily: POLICES.moyen, color: c.encre, textDecorationLine: "underline" } as const;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: coche }}
      onPress={() => onChange(!coche)}
      style={styles.cgu}
    >
      <View
        style={[
          styles.case,
          { borderColor: coche ? c.encre : c.trait, backgroundColor: coche ? c.encre : c.carte },
        ]}
      >
        {coche && <Check size={14} color={c.fond} strokeWidth={3} />}
      </View>
      <Texte ton="doux" style={{ flex: 1, fontSize: 14, lineHeight: 20 }}>
        J&apos;accepte les{" "}
        <Text accessibilityRole="link" style={lien} onPress={() => router.push("/cgu" as Href)}>
          conditions d&apos;utilisation
        </Text>{" "}
        et la{" "}
        <Text accessibilityRole="link" style={lien} onPress={() => router.push("/confidentialite" as Href)}>
          politique de confidentialité
        </Text>
        .
      </Texte>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 48,
    gap: 24,
    maxWidth: 480,
    width: "100%",
    alignSelf: "center",
  },
  carte: { borderWidth: 1, borderRadius: 18, padding: 20, gap: 16 },
  cgu: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  case: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
});
