import { Link } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChoixPays } from "@/components/choix-pays";
import { BoutonGoogle, GOOGLE_CONFIGURE, SeparateurEmail } from "@/components/bouton-google";
import { BoutonTheme } from "@/components/bouton-theme";
import { Filigrane } from "@/components/eclat";
import { Bouton, Champ, Texte } from "@/components/ui";
import { ErreurApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useCouleurs } from "@/lib/theme";

const SITE = process.env.EXPO_PUBLIC_SITE_URL ?? "http://localhost:3000";
const MOT_DE_PASSE_MIN = 8;

/** Inscription : le pays et les CGU sont les seuls éléments du profil exigés. */
export default function Inscription() {
  const c = useCouleurs();
  const { inscrire } = useSession();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [pays, setPays] = useState<string | null>(null);
  const [cgu, setCgu] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);

  const tropCourt = motDePasse.length > 0 && motDePasse.length < MOT_DE_PASSE_MIN;
  const complet = email.trim() && motDePasse.length >= MOT_DE_PASSE_MIN && pays && cgu;

  async function valider() {
    if (!complet || envoi || !pays) return;
    setEnvoi(true);
    setErreur(null);
    try {
      await inscrire({
        email: email.trim(),
        mot_de_passe: motDePasse,
        nom: nom.trim() || undefined,
        pays,
        accepte_cgu: cgu,
      });
    } catch (exception) {
      setErreur(
        exception instanceof ErreurApi ? exception.message : "L'inscription a échoué. Réessaie.",
      );
      setEnvoi(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <Filigrane />
      {/* En haut à droite, comme sur le formulaire du web. */}
      <View style={{ position: "absolute", top: 8, right: 12, zIndex: 1 }}>
        <SafeAreaView edges={["top"]}>
          <BoutonTheme />
        </SafeAreaView>
      </View>
      <KeyboardAwareScrollView bottomOffset={24} contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={{ gap: 6 }}>
            <Texte ton="titre">Créer mon compte</Texte>
            <Texte ton="doux">Gratuit. Tes cours restent à toi.</Texte>
          </View>

          {/* Google d'abord : le chemin le plus court sur un téléphone. */}
          {GOOGLE_CONFIGURE && (
            <View style={{ gap: 16 }}>
              <BoutonGoogle onErreur={setErreur} />
              <SeparateurEmail />
            </View>
          )}

          <View style={{ gap: 16 }}>
            <Champ libelle="Prénom (facultatif)" value={nom} onChangeText={setNom} autoComplete="given-name" />
            <Champ
              libelle="Adresse e-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="kossi@exemple.tg"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
            />
            <Champ
              libelle="Mot de passe"
              placeholder="Au moins 8 caractères"
              value={motDePasse}
              onChangeText={setMotDePasse}
              secret
              autoComplete="new-password"
              textContentType="newPassword"
              erreur={tropCourt ? `${MOT_DE_PASSE_MIN} caractères au moins.` : null}
            />
            <ChoixPays valeur={pays} onChange={setPays} />

            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: cgu }}
              onPress={() => setCgu((v) => !v)}
              style={styles.cgu}
            >
              <View
                style={[
                  styles.case,
                  { borderColor: cgu ? c.eclat : c.trait, backgroundColor: cgu ? c.eclat : c.carte },
                ]}
              >
                {cgu && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
              </View>
              <Texte ton="doux" style={{ flex: 1 }}>
                J&apos;accepte les{" "}
                <Texte
                  ton="doux"
                  style={{ color: c.eclat, textDecorationLine: "underline" }}
                  onPress={() => Linking.openURL(`${SITE}/cgu`)}
                >
                  conditions d&apos;utilisation
                </Texte>{" "}
                et la{" "}
                <Texte
                  ton="doux"
                  style={{ color: c.eclat, textDecorationLine: "underline" }}
                  onPress={() => Linking.openURL(`${SITE}/confidentialite`)}
                >
                  politique de confidentialité
                </Texte>
                .
              </Texte>
            </Pressable>

            {erreur && (
              <Texte ton="petit" style={{ color: c.echec }}>
                {erreur}
              </Texte>
            )}
            <Bouton libelle="Créer mon compte" onPress={valider} enCours={envoi} disabled={!complet} />
          </View>

          <View style={styles.bas}>
            <Texte ton="doux">Déjà un compte ?</Texte>
            <Link href="/connexion" style={{ color: c.eclat, fontWeight: "600", fontSize: 15 }}>
              Se connecter
            </Link>
          </View>
        </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, padding: 24, paddingTop: 32, gap: 28, maxWidth: 480, width: "100%", alignSelf: "center" },
  cgu: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  case: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginTop: 1 },
  bas: { flexDirection: "row", justifyContent: "center", gap: 6, flexWrap: "wrap" },
});
