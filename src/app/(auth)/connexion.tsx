import { Link } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { Eclat, Filigrane } from "@/components/eclat";
import { BoutonGoogle, GOOGLE_CONFIGURE, SeparateurEmail } from "@/components/bouton-google";
import { BoutonTheme } from "@/components/bouton-theme";
import { Bouton, Champ, Texte } from "@/components/ui";
import { ErreurApi } from "@/lib/api";
import { useSession } from "@/lib/session";
import { MARQUE, useCouleurs } from "@/lib/theme";

/** Connexion : l'écran d'entrée de l'app. */
export default function Connexion() {
  const c = useCouleurs();
  const { connecter } = useSession();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const champMotDePasse = useRef<TextInputInstance>(null);

  async function valider() {
    if (!email.trim() || !motDePasse || envoi) return;
    setEnvoi(true);
    setErreur(null);
    try {
      await connecter(email.trim(), motDePasse);
    } catch (exception) {
      setErreur(
        exception instanceof ErreurApi ? exception.message : "La connexion a échoué. Réessaie.",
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
          <View style={styles.marque}>
            <Eclat taille={56} />
            <Texte ton="titre" style={{ fontSize: 30, textAlign: "center" }}>
              {MARQUE}
            </Texte>
            <Texte ton="doux" style={{ textAlign: "center" }}>
              Ton cours devient des questions, une à la fois.
            </Texte>
          </View>

          {/* Google d'abord : le chemin le plus court sur un téléphone. */}
          {GOOGLE_CONFIGURE && (
            <View style={{ gap: 16 }}>
              <BoutonGoogle onErreur={setErreur} />
              <SeparateurEmail />
            </View>
          )}

          <View style={{ gap: 16 }}>
            <Champ
              libelle="Adresse e-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="kossi@exemple.tg"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => champMotDePasse.current?.focus()}
            />
            <Champ
              ref={champMotDePasse}
              libelle="Mot de passe"
              placeholder="Ton mot de passe"
              value={motDePasse}
              onChangeText={setMotDePasse}
              secret
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={valider}
            />
            {erreur && (
              <Texte ton="petit" style={{ color: c.echec }}>
                {erreur}
              </Texte>
            )}
            <Bouton
              libelle="Se connecter"
              onPress={valider}
              enCours={envoi}
              disabled={!email.trim() || !motDePasse}
            />
          </View>

          <View style={styles.bas}>
            <Texte ton="doux">Pas encore de compte ?</Texte>
            <Link href="/inscription" style={{ color: c.eclat, fontWeight: "600", fontSize: 15 }}>
              Créer mon compte
            </Link>
          </View>
        </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: "center", padding: 24, gap: 36, maxWidth: 480, width: "100%", alignSelf: "center" },
  marque: { alignItems: "center", gap: 10 },
  bas: { flexDirection: "row", justifyContent: "center", gap: 6, flexWrap: "wrap" },
});
