/**
 * Le gabarit des pages légales — portage de school_front/src/components/page-legale.tsx.
 *
 * Lisibles, datées, sans rien autour. Sur mobile, l'en-tête du web (logo vers
 * l'accueil, bouton de thème) devient un retour : le thème suit le téléphone.
 */

import { router, type Href } from "expo-router";
import { ChevronLeft } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { MARQUE, POLICES, useCouleurs } from "@/lib/theme";

import { BoutonTheme } from "./bouton-theme";
import { Eclat } from "./eclat";
import { Texte } from "./ui";

export function PageLegale({
  titre,
  version,
  children,
}: {
  titre: string;
  version: string;
  children: React.ReactNode;
}) {
  const c = useCouleurs();
  const date = new Date(`${version}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fond }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 8,
          paddingVertical: 6,
          borderBottomWidth: 1,
          borderBottomColor: c.trait,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retour"
          hitSlop={10}
          onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}
        >
          <ChevronLeft size={24} color={c.encre} />
        </Pressable>
        <Eclat taille={20} />
        <Texte style={{ fontFamily: POLICES.titre, fontSize: 15, flex: 1 }}>{MARQUE}</Texte>
        <BoutonTheme />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 32, gap: 32 }}>
        <View style={{ gap: 8 }}>
          <Texte ton="titre" style={{ fontSize: 30, lineHeight: 36 }}>
            {titre}
          </Texte>
          <Texte ton="doux" style={{ fontSize: 14 }}>
            En vigueur depuis le {date}.
          </Texte>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <Texte style={{ fontFamily: POLICES.titre, fontSize: 18, lineHeight: 24 }}>{titre}</Texte>
      <View style={{ gap: 10 }}>{children}</View>
    </View>
  );
}

/** Un paragraphe, en gris comme le texte courant du web. */
export function Paragraphe({ children }: { children: React.ReactNode }) {
  return (
    <Texte ton="doux" style={{ fontSize: 15, lineHeight: 24 }}>
      {children}
    </Texte>
  );
}

/** Une liste à puces : `<ul>` n'existe pas sur mobile. */
export function Liste({ elements }: { elements: React.ReactNode[] }) {
  return (
    <View style={{ gap: 8 }}>
      {elements.map((element, index) => (
        <View key={index} style={{ flexDirection: "row", gap: 8, paddingLeft: 4 }}>
          <Texte ton="doux" style={{ fontSize: 15, lineHeight: 24 }}>
            •
          </Texte>
          <Texte ton="doux" style={{ flex: 1, fontSize: 15, lineHeight: 24 }}>
            {element}
          </Texte>
        </View>
      ))}
    </View>
  );
}

/** Le `<strong>` du web : en gras, et dans la couleur du texte. */
export function Fort({ children }: { children: React.ReactNode }) {
  const c = useCouleurs();
  return <Text style={{ fontFamily: POLICES.gras, color: c.encre }}>{children}</Text>;
}

/** Un lien vers une autre page légale, au fil du texte. */
export function LienLegal({ vers, children }: { vers: "/cgu" | "/confidentialite"; children: React.ReactNode }) {
  const c = useCouleurs();
  return (
    <Text
      accessibilityRole="link"
      onPress={() => router.push(vers as Href)}
      style={{ fontFamily: POLICES.moyen, color: c.encre, textDecorationLine: "underline" }}
    >
      {children}
    </Text>
  );
}

/**
 * Ce qui reste à remplir avant la mise en ligne. Volontairement voyant : une
 * page légale publiée avec un trou doit sauter aux yeux, pas se fondre.
 */
export function ACompleter({ children }: { children: React.ReactNode }) {
  const c = useCouleurs();
  return (
    <Text
      style={{
        backgroundColor: c.attentionFond,
        color: c.attention,
        fontFamily: POLICES.moyen,
      }}
    >
      [À COMPLÉTER : {children}]
    </Text>
  );
}
