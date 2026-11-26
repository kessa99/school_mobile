/**
 * Les briques d'interface : textes, champs, boutons, dans la charte Éclipse.
 *
 * Peu de pièces, réutilisées partout : un écran mobile tient en quelques
 * éléments, et ils doivent se ressembler d'un écran à l'autre.
 */

import { Eye, EyeOff } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { POLICES, useCouleurs } from "@/lib/theme";

type Ton = "titre" | "texte" | "doux" | "petit" | "fort";

export function Texte({ ton = "texte", style, ...props }: TextProps & { ton?: Ton }) {
  const c = useCouleurs();
  const styles: Record<Ton, TextStyle> = {
    titre: { fontFamily: POLICES.titre, fontSize: 28, lineHeight: 32, color: c.encre },
    texte: { fontFamily: POLICES.texte, fontSize: 16, lineHeight: 23, color: c.encre },
    doux: { fontFamily: POLICES.texte, fontSize: 15, lineHeight: 22, color: c.doux },
    petit: { fontFamily: POLICES.texte, fontSize: 13, lineHeight: 18, color: c.discret },
    fort: { fontFamily: POLICES.gras, fontSize: 16, lineHeight: 22, color: c.encre },
  };
  return <Text style={[styles[ton], style]} {...props} />;
}

export function Champ({
  libelle,
  erreur,
  secret,
  style,
  ref,
  ...props
}: TextInputProps & {
  libelle: string;
  erreur?: string | null;
  secret?: boolean;
  ref?: React.Ref<TextInputInstance>;
}) {
  const c = useCouleurs();
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Texte ton="fort" style={{ fontSize: 14 }}>
        {libelle}
      </Texte>
      <View
        style={[
          styles.champ,
          { backgroundColor: c.carte, borderColor: erreur ? c.echec : c.trait },
        ]}
      >
        <TextInput
          ref={ref}
          accessibilityLabel={libelle}
          placeholderTextColor={c.discret}
          secureTextEntry={secret && !visible}
          style={[styles.saisie, { color: c.encre }, style]}
          {...props}
        />
        {secret && (
          <Pressable
            onPress={() => setVisible((v) => !v)}
            accessibilityLabel={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            hitSlop={10}
            style={styles.oeil}
          >
            {visible ? <EyeOff size={20} color={c.doux} /> : <Eye size={20} color={c.doux} />}
          </Pressable>
        )}
      </View>
      {erreur ? (
        <Texte ton="petit" style={{ color: c.echec }}>
          {erreur}
        </Texte>
      ) : null}
    </View>
  );
}

export function Bouton({
  libelle,
  enCours,
  variante = "plein",
  style,
  disabled,
  ...props
}: PressableProps & {
  libelle: string;
  enCours?: boolean;
  variante?: "plein" | "contour" | "eclat";
  style?: StyleProp<ViewStyle>;
}) {
  const c = useCouleurs();
  const fond = variante === "plein" ? c.encre : variante === "eclat" ? c.eclat : "transparent";
  const encre = variante === "contour" ? c.encre : variante === "plein" ? c.fond : "#FFFFFF";
  const inactif = disabled || enCours;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={inactif}
      style={({ pressed }) => [
        styles.bouton,
        {
          backgroundColor: fond,
          borderColor: variante === "contour" ? c.trait : fond,
          opacity: inactif ? 0.5 : pressed ? 0.85 : 1,
        },
        style,
      ]}
      {...props}
    >
      {enCours ? (
        <ActivityIndicator color={encre} />
      ) : (
        <Text style={{ fontFamily: POLICES.gras, fontSize: 16, color: encre }}>{libelle}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  champ: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 14,
    minHeight: 52,
  },
  saisie: { flex: 1, paddingHorizontal: 14, fontSize: 16, fontFamily: POLICES.texte, minHeight: 50 },
  oeil: { paddingHorizontal: 14 },
  bouton: {
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
});
