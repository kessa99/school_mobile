/**
 * Les pièces des écrans en conversation (Réviser, Prof), reprises du web
 * (school_front, components/chat.tsx) : l'élève à droite dans une bulle, le
 * prof à gauche en texte libre sous sa signature, la barre arrondie en bas.
 */

import { ArrowUp, BookOpen, FileText } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Animated, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";

import { POLICES, useCouleurs } from "@/lib/theme";

import { Croissant } from "./eclat";
import { Texte } from "./ui";

export function SignatureProf() {
  const c = useCouleurs();
  return (
    <View style={styles.signature}>
      <Croissant taille={20} fond={c.fond} />
      <Texte ton="fort" style={{ fontSize: 13 }}>
        Le prof
      </Texte>
    </View>
  );
}

/** Trois points qui respirent : le prof réfléchit. */
export function AttenteProf() {
  const c = useCouleurs();
  // Créées une fois, gardées d'un rendu à l'autre.
  const [points] = useState(() => [0, 1, 2].map(() => new Animated.Value(0.25)));

  useEffect(() => {
    const boucle = Animated.loop(
      Animated.stagger(
        150,
        points.map((point) =>
          Animated.sequence([
            Animated.timing(point, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(point, { toValue: 0.25, duration: 300, useNativeDriver: true }),
          ]),
        ),
      ),
    );
    boucle.start();
    return () => boucle.stop();
  }, [points]);

  return (
    <View accessibilityLabel="Le prof réfléchit" style={{ gap: 8 }}>
      <SignatureProf />
      <View style={{ flexDirection: "row", gap: 5 }}>
        {points.map((point, index) => (
          <Animated.View
            key={index}
            style={[styles.point, { backgroundColor: c.doux, opacity: point }]}
          />
        ))}
      </View>
    </View>
  );
}

export function BulleEleve({
  texte,
  piece,
  passage,
  ton,
}: {
  texte: string;
  piece?: string;
  passage?: string;
  /** Une réponse de révision, une fois jugée. */
  ton?: "juste" | "faux";
}) {
  const c = useCouleurs();
  const fond = ton === "juste" ? c.pretFond : ton === "faux" ? c.echecFond : c.bulle;
  const encre = ton === "juste" ? c.pret : ton === "faux" ? c.echec : c.encre;
  const jointe = piece ?? passage;
  return (
    <View style={{ alignSelf: "flex-end", maxWidth: "82%", alignItems: "flex-end", gap: 6 }}>
      {jointe ? <Jointe nom={jointe} fichier={piece !== undefined} /> : null}
      {texte ? (
        <View style={[styles.bulle, { backgroundColor: fond }]}>
          <Texte style={{ color: encre, fontSize: 15, lineHeight: 21 }}>{texte}</Texte>
        </View>
      ) : null}
    </View>
  );
}

/** La pastille d'une pièce jointe : un fichier, ou un passage du cours. */
export function Jointe({
  nom,
  fichier,
  droite,
}: {
  nom: string;
  fichier: boolean;
  droite?: React.ReactNode;
}) {
  const c = useCouleurs();
  const Icone = fichier ? FileText : BookOpen;
  return (
    <View style={[styles.jointe, { backgroundColor: c.eclatFond }]}>
      <Icone size={14} color={c.eclat} />
      <Texte numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, flexShrink: 1 }}>
        {nom}
      </Texte>
      {droite}
    </View>
  );
}

/** Une réponse du prof : texte libre, et d'où elle vient dans le cours. */
export function MessageProf({
  texte,
  source,
  page,
  note,
}: {
  texte: string;
  source?: string | null;
  page?: number | null;
  /** Un message de service (erreur, rien trouvé) : en retrait. */
  note?: boolean;
}) {
  const c = useCouleurs();
  return (
    <View style={{ gap: 8 }}>
      <SignatureProf />
      <Texte style={{ fontSize: 15, lineHeight: 23, color: note ? c.doux : c.encre }}>{texte}</Texte>
      {source ? (
        <View style={[styles.source, { backgroundColor: c.eclatFond }]}>
          <Texte style={{ fontSize: 12, lineHeight: 16, color: c.eclatTexte }}>
            D&apos;après ton cours · {source}
            {page != null ? `, page ${page}` : ""}
          </Texte>
        </View>
      ) : null}
    </View>
  );
}

/** Une réponse rapide, sous le dernier message. */
export function PuceAction({
  libelle,
  onPress,
  principale,
}: {
  libelle: string;
  onPress: () => void;
  /** L'action attendue : remplie, pour qu'on la trouve sans chercher. */
  principale?: boolean;
}) {
  const c = useCouleurs();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.puce,
        principale
          ? { backgroundColor: c.encre, borderColor: c.encre }
          : { backgroundColor: c.carte, borderColor: c.trait },
        pressed && { opacity: 0.8 },
      ]}
    >
      <Texte
        style={{
          fontSize: 14,
          fontFamily: principale ? POLICES.gras : POLICES.texte,
          color: principale ? c.fond : c.encre,
        }}
      >
        {libelle}
      </Texte>
    </Pressable>
  );
}

export function BarreSaisie({
  valeur,
  onChange,
  onEnvoyer,
  placeholder,
  peutEnvoyer,
  desactive = false,
  maxLength = 1000,
  libelle,
  aide,
  gauche,
}: {
  valeur: string;
  onChange: (valeur: string) => void;
  onEnvoyer: () => void;
  placeholder: string;
  peutEnvoyer: boolean;
  desactive?: boolean;
  maxLength?: number;
  /** Lu par les lecteurs d'écran à la place du placeholder. */
  libelle: string;
  aide?: string;
  /** Le + du prof, par exemple. */
  gauche?: React.ReactNode;
}) {
  const c = useCouleurs();
  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 4, paddingBottom: 8 }}>
      <View
        style={[
          styles.barre,
          { backgroundColor: c.carte, borderColor: c.trait, opacity: desactive ? 0.6 : 1 },
          gauche ? { paddingLeft: 6 } : null,
        ]}
      >
        {gauche}
        <TextInput
          accessibilityLabel={libelle}
          value={valeur}
          onChangeText={onChange}
          editable={!desactive}
          multiline
          // Le navigateur ouvre une zone de texte sur deux lignes : une seule
          // suffit, elle grandit avec le texte. Les téléphones font déjà ainsi.
          {...(Platform.OS === "web" ? { numberOfLines: 1 } : {})}
          maxLength={maxLength}
          placeholder={placeholder}
          placeholderTextColor={c.discret}
          style={[styles.saisie, { color: c.encre }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Envoyer"
          disabled={!peutEnvoyer}
          onPress={onEnvoyer}
          style={[styles.envoyer, { backgroundColor: c.eclat, opacity: peutEnvoyer ? 1 : 0.35 }]}
        >
          <ArrowUp size={20} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
      </View>
      {aide ? (
        <Texte ton="petit" style={{ textAlign: "center", marginTop: 6, fontSize: 12 }}>
          {aide}
        </Texte>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  signature: { flexDirection: "row", alignItems: "center", gap: 8 },
  point: { width: 7, height: 7, borderRadius: 4 },
  bulle: {
    alignSelf: "flex-end",
    maxWidth: "82%",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 22,
    borderBottomRightRadius: 6,
  },
  jointe: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "100%",
    borderRadius: 999,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  source: { alignSelf: "flex-start", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  puce: {
    minHeight: 40,
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  barre: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
    borderRadius: 28,
    borderWidth: 1,
    padding: 6,
    paddingLeft: 16,
  },
  saisie: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 16,
    fontFamily: POLICES.texte,
  },
  envoyer: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});

/** Un bouton rond de l'en-tête, à gauche ou à droite. */
export function BoutonRond({
  libelle,
  onPress,
  children,
}: {
  libelle: string;
  onPress: () => void;
  children: React.ReactNode;
}) {
  const c = useCouleurs();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={libelle}
      onPress={onPress}
      style={({ pressed }) => [
        stylesRond.rond,
        { backgroundColor: pressed ? c.bulle : c.carte, borderColor: c.trait },
      ]}
    >
      {children}
    </Pressable>
  );
}

const stylesRond = StyleSheet.create({
  rond: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
