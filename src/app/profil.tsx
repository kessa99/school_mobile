import { Redirect, router, type Href } from "expo-router";
import { ChevronRight, LogOut } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChampMatiere } from "@/components/compte-champ-matiere";
import { ChoixListe } from "@/components/compte-choix";
import { ChoixPays } from "@/components/choix-pays";
import { EnteteRetour } from "@/components/entete-retour";
import { Chargement, Erreur } from "@/components/etats";
import { Bouton, Champ, Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { dateCourte } from "@/lib/format";
import { LIBELLES_OBJECTIF, LIBELLES_SITUATION } from "@/lib/labels";
import { useSession } from "@/lib/session";
import { POLICES, useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type { Objectif, Profil, Situation } from "@/types/api";

const AUCUN = "aucun";

// Les `as Href` tiennent tant que les routes typées (.expo/types) n'ont pas été
// régénérées par `expo start` : elles ignorent encore les écrans nouveaux.

/**
 * Le profil — portage de school_front/src/app/(app)/profil/page.tsx.
 *
 * Sur mobile, c'est aussi le compte : ce que le menu du compte et la
 * navigation du web ouvrent (copies, explications, comptes, déconnexion) se
 * retrouve en bas de l'écran.
 */
export default function EcranProfil() {
  const c = useCouleurs();
  const { etat } = useSession();
  const { donnees, chargement, erreur, recharger } = useApi<Profil>("/profil");

  if (etat !== "connecte") return <Redirect href="/connexion" />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <EnteteRetour titre="Mon profil" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          {chargement ? (
            <Chargement lignes={3} />
          ) : erreur ? (
            <Erreur message={erreur} onReessayer={recharger} />
          ) : donnees ? (
            <Formulaire initial={donnees} />
          ) : null}
          <Compte />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Monté une fois le profil chargé : le brouillon part de la bonne valeur. */
function Formulaire({ initial }: { initial: Profil }) {
  const c = useCouleurs();
  const { utilisateur } = useSession();
  const [profil, setProfil] = useState<Profil>(initial);
  const [envoi, setEnvoi] = useState(false);
  // Pas de toast sur mobile : le résultat s'affiche sous le bouton.
  const [retour, setRetour] = useState<{ ok: boolean; message: string } | null>(null);

  function modifier(champs: Partial<Profil>) {
    setProfil((actuel) => ({ ...actuel, ...champs }));
  }

  async function enregistrer() {
    setEnvoi(true);
    setRetour(null);
    try {
      const maj = await api.put<Profil>("/profil", {
        pays: profil.pays,
        ville: profil.ville ?? "",
        situation: profil.situation,
        domaine: profil.domaine ?? "",
        objectif: profil.objectif,
      });
      setProfil(maj);
      setRetour({ ok: true, message: "Profil enregistré." });
    } catch (exception) {
      setRetour({
        ok: false,
        message: exception instanceof ErreurApi ? exception.message : "L'enregistrement a échoué.",
      });
    } finally {
      setEnvoi(false);
    }
  }

  const situations = [
    { valeur: AUCUN, libelle: "Je préfère ne pas dire" },
    ...Object.entries(LIBELLES_SITUATION).map(([valeur, libelle]) => ({ valeur, libelle })),
  ];
  const objectifs = [
    { valeur: AUCUN, libelle: "Je préfère ne pas dire" },
    ...Object.entries(LIBELLES_OBJECTIF).map(([valeur, libelle]) => ({ valeur, libelle })),
  ];

  return (
    <View style={{ gap: 20 }}>
      <Texte ton="doux" style={{ fontSize: 14 }}>
        Qui tu es et ce que tu cherches : ça nous aide à faire un outil qui te
        ressemble. Seul le pays est obligatoire.
      </Texte>

      <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }]}>
        {(utilisateur?.nom || utilisateur?.email) && (
          <View style={[styles.identite, { borderBottomColor: c.trait }]}>
            {utilisateur.nom && (
              <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>{utilisateur.nom}</Texte>
            )}
            {utilisateur.email && (
              <Texte ton="doux" style={{ fontSize: 14 }}>
                {utilisateur.email}
              </Texte>
            )}
          </View>
        )}

        <ChoixPays valeur={profil.pays} onChange={(pays) => modifier({ pays })} />
        <Champ
          libelle="Ville"
          value={profil.ville ?? ""}
          maxLength={100}
          placeholder="Lomé"
          onChangeText={(ville) => modifier({ ville })}
        />
        <ChoixListe
          libelle="Ta situation"
          options={situations}
          valeur={profil.situation ?? AUCUN}
          onChange={(v) => modifier({ situation: v === AUCUN ? null : (v as Situation) })}
        />
        <ChoixListe
          libelle="Ce que tu cherches"
          options={objectifs}
          valeur={profil.objectif ?? AUCUN}
          onChange={(v) => modifier({ objectif: v === AUCUN ? null : (v as Objectif) })}
        />
        <ChampMatiere
          libelle="Domaine d'étude ou de travail"
          valeur={profil.domaine ?? ""}
          onChange={(domaine) => modifier({ domaine })}
        />
      </View>

      <View style={{ gap: 10 }}>
        <Bouton
          libelle={envoi ? "Enregistrement…" : "Enregistrer"}
          onPress={enregistrer}
          disabled={envoi || !profil.pays}
        />
        {retour && (
          <Texte
            ton="petit"
            accessibilityRole={retour.ok ? undefined : "alert"}
            style={{ color: retour.ok ? c.pret : c.echec, fontSize: 14 }}
          >
            {retour.message}
          </Texte>
        )}
      </View>

      <View style={[styles.section, { borderTopColor: c.trait }]}>
        <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>Conditions d&apos;utilisation</Texte>
        <Texte ton="doux" style={{ fontSize: 14 }}>
          {profil.cgu_acceptees_at
            ? `Acceptées le ${dateCourte(profil.cgu_acceptees_at)}.`
            : "Pas encore acceptées."}{" "}
          <Texte
            ton="doux"
            accessibilityRole="link"
            style={styles.lien}
            onPress={() => router.push("/cgu" as Href)}
          >
            Les relire
          </Texte>{" "}
          ·{" "}
          <Texte
            ton="doux"
            accessibilityRole="link"
            style={styles.lien}
            onPress={() => router.push("/confidentialite" as Href)}
          >
            Ce que nous faisons de tes données
          </Texte>
        </Texte>
      </View>
    </View>
  );
}

/** Les destinations du compte : celles de l'en-tête web, en lignes. */
function Compte() {
  const c = useCouleurs();
  const { utilisateur, deconnecter } = useSession();
  const liens: { href: Href; libelle: string }[] = [
    { href: "/copies" as Href, libelle: "Mes copies" },
    { href: "/explications" as Href, libelle: "Explications" },
    ...(utilisateur?.role === "admin" ? [{ href: "/admin" as Href, libelle: "Comptes" }] : []),
  ];

  return (
    <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait, padding: 4, gap: 0 }]}>
      {liens.map(({ href, libelle }) => (
        <Pressable
          key={libelle}
          accessibilityRole="link"
          onPress={() => router.push(href)}
          style={({ pressed }) => [styles.ligne, pressed && { backgroundColor: c.bulle }]}
        >
          <Texte style={{ flex: 1, fontFamily: POLICES.moyen, fontSize: 15 }}>{libelle}</Texte>
          <ChevronRight size={18} color={c.discret} />
        </Pressable>
      ))}
      <View style={{ height: 1, backgroundColor: c.trait, marginVertical: 4 }} />
      <Pressable
        accessibilityRole="button"
        onPress={() => void deconnecter()}
        style={({ pressed }) => [styles.ligne, pressed && { backgroundColor: c.bulle }]}
      >
        <LogOut size={18} color={c.doux} />
        <Texte style={{ flex: 1, fontFamily: POLICES.moyen, fontSize: 15 }}>Se déconnecter</Texte>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 24, paddingBottom: 40 },
  carte: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 16 },
  identite: { gap: 2, borderBottomWidth: 1, paddingBottom: 16 },
  section: { gap: 6, borderTopWidth: 1, paddingTop: 20 },
  lien: { fontSize: 14, textDecorationLine: "underline" },
  ligne: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
});
