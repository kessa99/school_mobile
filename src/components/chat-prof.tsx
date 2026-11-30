/**
 * Le prof, en conversation — portage de school_front/src/components/chat-prof.tsx.
 *
 * Une question ouvre un fil ; les deux relances suivantes le prolongent (le
 * serveur les borne), puis la question d'après en ouvre un neuf. Le + joint une
 * photo, un fichier, un passage du cours, ou envoie une copie à corriger.
 *
 * `documentId` : le cours interrogé. Sans lui, le prof cherche dans tous les
 * cours de l'élève, et le passage du cours n'est pas proposé. Changer de cours,
 * c'est changer de prof : le parent passe `key={documentId}` pour repartir de zéro.
 */

import * as DocumentPicker from "expo-document-picker";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import {
  BookOpen,
  Camera,
  CircleHelp,
  FileText,
  History,
  PenLine,
  Plus,
  SquarePen,
  X,
} from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { ErreurApi, api } from "@/lib/api";
import { joindre, type Piece } from "@/lib/piece";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { CopieResume, Correction, ExplicationProduite, Section } from "@/types/api";

import {
  AttenteProf,
  BarreSaisie,
  BoutonRond,
  BulleEleve,
  Jointe,
  MessageProf,
  PuceAction,
  SignatureProf,
} from "./chat";
import { Texte } from "./ui";

/** Pièce jointe au prof : lue pour une question, jamais ajoutée aux cours. */
const MAX_MO_PIECE = 10;
const FORMATS_FICHIER = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const ATTENTE_COPIE_MS = 3000;

const SANS_CONTEXTE =
  "Je ne trouve pas de quoi répondre dans ton cours. Reformule avec ses mots, ou joins le passage qui te bloque. Je préfère te le dire plutôt qu'inventer.";

type Message =
  | { id: number; role: "eleve"; texte: string; piece?: string; passage?: string }
  | {
      id: number;
      role: "prof";
      texte: string;
      source?: string | null;
      page?: number | null;
      note?: boolean;
    }
  | { id: number; role: "copie"; correctionId: string; apercu: string | null };

type SansId<T> = T extends unknown ? Omit<T, "id"> : never;

interface Passage {
  index: number;
  titre: string;
}

/** Une image du sélecteur, sous la forme que l'envoi attend. */
function depuisImage(asset: ImagePicker.ImagePickerAsset): Piece {
  const type = asset.mimeType ?? "image/jpeg";
  return {
    uri: asset.uri,
    nom: asset.fileName ?? `photo.${type.split("/")[1] ?? "jpg"}`,
    type,
    taille: asset.fileSize,
    fichier: asset.file,
  };
}

async function prendrePhoto(): Promise<Piece | null> {
  if (Platform.OS !== "web") {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return null;
  }
  const resultat = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 });
  return resultat.canceled ? null : depuisImage(resultat.assets[0]);
}

async function choisirPhoto(): Promise<Piece | null> {
  const resultat = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 0.8,
  });
  return resultat.canceled ? null : depuisImage(resultat.assets[0]);
}

async function choisirFichier(): Promise<Piece | null> {
  const resultat = await DocumentPicker.getDocumentAsync({
    type: FORMATS_FICHIER,
    copyToCacheDirectory: true,
  });
  if (resultat.canceled) return null;
  const asset = resultat.assets[0];
  return {
    uri: asset.uri,
    nom: asset.name,
    type: asset.mimeType ?? "application/pdf",
    taille: asset.size,
    fichier: asset.file,
  };
}

export function ChatProf({
  documentId,
  titre,
  selecteur,
}: {
  documentId: string | null;
  /** Affiché au centre de l'en-tête quand aucun sélecteur n'est fourni. */
  titre?: string;
  /** Le choix du cours, à la place du titre. */
  selecteur?: React.ReactNode;
}) {
  const c = useCouleurs();
  const [messages, setMessages] = useState<Message[]>([]);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [relances, setRelances] = useState(0);
  const [piece, setPiece] = useState<Piece | null>(null);
  const [passage, setPassage] = useState<Passage | null>(null);
  const [choixPassage, setChoixPassage] = useState(false);
  const [plan, setPlan] = useState<Section[] | null>(null);

  const compteur = useRef(0);
  const fil = useRef<ScrollViewInstance>(null);

  // Le plan du cours : pour joindre un passage, et deviner où en est l'élève.
  useEffect(() => {
    if (!documentId) return;
    let vivant = true;
    api
      .get<Section[]>(`/documents/${documentId}/sections`)
      .then((liste) => vivant && setPlan(liste))
      .catch(() => vivant && setPlan([]));
    return () => {
      vivant = false;
    };
  }, [documentId]);
  const sections = documentId ? (plan?.filter((s) => s.nature !== "autre") ?? null) : [];

  function ajouter(message: SansId<Message>) {
    compteur.current += 1;
    const id = compteur.current;
    setMessages((liste) => [...liste, { ...message, id } as Message]);
  }

  function nouvelleQuestion() {
    setMessages([]);
    setRelances(0);
    setPiece(null);
    setPassage(null);
    setTexte("");
  }

  async function demander(
    question: string,
    options: { passage?: Passage | null; piece?: Piece | null } = {},
  ) {
    const joint = options.piece ?? null;
    const extrait = options.passage ?? null;
    // Un passage joint sans question : l'intention va de soi.
    const enonce = question.trim() || (extrait ? "Explique-moi ce passage." : "");
    if (envoi || (!joint && enonce.length < 3)) return;

    ajouter({ role: "eleve", texte: enonce, piece: joint?.nom, passage: extrait?.titre });
    setTexte("");
    setPiece(null);
    setPassage(null);
    setEnvoi(true);

    try {
      let resultat: ExplicationProduite;
      if (joint) {
        const donnees = new FormData();
        await joindre(donnees, "file", joint);
        donnees.append("question", enonce);
        if (documentId) donnees.append("document_id", documentId);
        resultat = await api.envoyerFichier<ExplicationProduite>(
          "/explications/piece-jointe",
          donnees,
        );
      } else {
        resultat = await api.post<ExplicationProduite>("/explications", {
          question: enonce,
          // Un passage ou une pièce change de sujet : c'est une question neuve.
          poursuivre: relances > 0 && !extrait,
          ...(documentId ? { document_id: documentId } : {}),
          ...(extrait ? { section_index: extrait.index } : {}),
        });
      }
      ajouter({
        role: "prof",
        texte: resultat.reponse ?? SANS_CONTEXTE,
        source: resultat.source,
        page: resultat.page,
      });
      setRelances(resultat.trouvee ? resultat.relances_restantes : 0);
    } catch (exception) {
      const message =
        exception instanceof ErreurApi
          ? exception.message
          : "Je n'arrive pas à te répondre. Réessaie.";
      ajouter({ role: "prof", texte: message, note: true });
      // Fil épuisé : la question suivante en ouvrira un neuf.
      if (exception instanceof ErreurApi && exception.statut === 409) setRelances(0);
    } finally {
      setEnvoi(false);
    }
  }

  async function corrigerCopie(fichier: Piece) {
    if (envoi) return;
    if ((fichier.taille ?? 0) > MAX_MO_PIECE * 1024 * 1024) {
      ajouter({ role: "prof", texte: `Cette photo dépasse ${MAX_MO_PIECE} Mo.`, note: true });
      return;
    }
    ajouter({ role: "eleve", texte: "Corrige ma copie.", piece: fichier.nom });
    setEnvoi(true);
    const donnees = new FormData();
    try {
      await joindre(donnees, "file", fichier);
      const copie = await api.envoyerFichier<CopieResume>("/corrections", donnees);
      ajouter({ role: "copie", correctionId: copie.id, apercu: fichier.uri });
    } catch (exception) {
      ajouter({
        role: "prof",
        texte:
          exception instanceof ErreurApi
            ? exception.message
            : "L'envoi de ta copie a échoué. Réessaie.",
        note: true,
      });
    } finally {
      setEnvoi(false);
    }
  }

  function choisirPiece(fichier: Piece | null) {
    if (!fichier) return;
    if ((fichier.taille ?? 0) > MAX_MO_PIECE * 1024 * 1024) {
      ajouter({
        role: "prof",
        texte: `Ce fichier dépasse ${MAX_MO_PIECE} Mo. Envoie seulement la page qui te bloque.`,
        note: true,
      });
      return;
    }
    setPassage(null);
    setPiece(fichier);
  }

  // La dernière section générée : c'est là que l'élève en est.
  const derniere = sections?.filter((s) => s.fiche !== null).at(-1) ?? null;
  const dernierProf = [...messages].reverse().find((m) => m.role === "prof");
  const relancesVisibles = relances > 0 && dernierProf && !dernierProf.note && !envoi;
  const peutEnvoyer = !envoi && (piece !== null || passage !== null || texte.trim().length >= 3);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
      <View style={styles.entete}>
        <BoutonRond libelle="Mes explications passées" onPress={() => router.push("/explications")}>
          <History size={18} color={c.encre} />
        </BoutonRond>
        <View style={{ flex: 1, alignItems: "center" }}>
          {selecteur ?? (
            <Texte numberOfLines={1} style={{ fontFamily: POLICES.gras, fontSize: 14 }}>
              {titre ?? "Le prof"}
            </Texte>
          )}
        </View>
        <BoutonRond libelle="Nouvelle question" onPress={nouvelleQuestion}>
          <SquarePen size={18} color={c.encre} />
        </BoutonRond>
      </View>

      <ScrollView
        ref={fil}
        style={{ flex: 1 }}
        contentContainerStyle={messages.length === 0 ? { flexGrow: 1, padding: 16 } : styles.fil}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => fil.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 ? (
          <Ouverture
            derniere={derniere}
            onDerniere={() =>
              derniere &&
              demander("Explique-moi cette partie.", {
                passage: { index: derniere.index, titre: derniere.titre },
              })
            }
            onVerifier={() => demander("Pose-moi une question pour vérifier que j'ai compris.")}
            onCopie={async () => {
              const photo = await choisirPhoto();
              if (photo) corrigerCopie(photo);
            }}
          />
        ) : (
          <>
            {messages.map((message) =>
              message.role === "eleve" ? (
                <BulleEleve
                  key={message.id}
                  texte={message.texte}
                  piece={message.piece}
                  passage={message.passage}
                />
              ) : message.role === "copie" ? (
                <CopieEnCorrection
                  key={message.id}
                  correctionId={message.correctionId}
                  apercu={message.apercu}
                />
              ) : (
                <MessageProf
                  key={message.id}
                  texte={message.texte}
                  source={message.source}
                  page={message.page}
                  note={message.note}
                />
              ),
            )}
            {envoi && <AttenteProf />}
            {relancesVisibles && (
              <View style={styles.puces}>
                {["Donne un autre exemple", "Pose-moi une question dessus"].map((relance) => (
                  <PuceAction key={relance} libelle={relance} onPress={() => demander(relance)} />
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {(piece || passage) && (
        <View style={{ paddingHorizontal: 12, paddingBottom: 6, flexDirection: "row" }}>
          <Jointe
            nom={piece ? piece.nom : (passage?.titre ?? "")}
            fichier={piece !== null}
            droite={
              <Pressable
                accessibilityLabel="Retirer la pièce jointe"
                hitSlop={8}
                onPress={() => {
                  setPiece(null);
                  setPassage(null);
                }}
              >
                <X size={14} color={c.encre} />
              </Pressable>
            }
          />
        </View>
      )}

      {choixPassage && (
        <ChoixPassage
          sections={sections}
          onChoisir={(section) => {
            setPiece(null);
            setPassage({ index: section.index, titre: section.titre });
            setChoixPassage(false);
          }}
          onFermer={() => setChoixPassage(false)}
        />
      )}

      <BarreSaisie
        libelle="Ta question au prof"
        valeur={texte}
        onChange={setTexte}
        onEnvoyer={() => demander(texte, { piece, passage })}
        peutEnvoyer={peutEnvoyer}
        placeholder={
          piece || passage
            ? "Que veux-tu savoir ?"
            : relances > 0
              ? "Relance le prof"
              : "Pose ta question au prof"
        }
        gauche={
          <MenuPlus
            coursChoisi={documentId !== null}
            onPhoto={async () => choisirPiece(await prendrePhoto())}
            onCopie={async () => {
              const photo = await choisirPhoto();
              if (photo) corrigerCopie(photo);
            }}
            onPassage={() => setChoixPassage(true)}
            onFichier={async () => choisirPiece(await choisirFichier())}
          />
        }
        aide={
          relances > 0
            ? `Encore ${relances} relance${relances > 1 ? "s" : ""} sur cette question`
            : messages.length > 0
              ? "Ta prochaine question en ouvre une nouvelle"
              : "Je réponds à partir de ton cours"
        }
      />
    </KeyboardAvoidingView>
  );
}

function Ouverture({
  derniere,
  onDerniere,
  onVerifier,
  onCopie,
}: {
  derniere: Section | null;
  onDerniere: () => void;
  onVerifier: () => void;
  onCopie: () => void;
}) {
  const c = useCouleurs();
  const suggestions = [
    ...(derniere
      ? [{ libelle: "Explique-moi la dernière partie", icone: BookOpen, action: onDerniere }]
      : []),
    { libelle: "Pose-moi une question pour vérifier", icone: CircleHelp, action: onVerifier },
    { libelle: "Corriger une copie en photo", icone: Camera, action: onCopie },
  ];

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.accroche}>
        <Texte ton="titre" style={{ fontSize: 26, lineHeight: 30, textAlign: "center" }}>
          Qu&apos;est-ce qui te bloque ?
        </Texte>
        <Texte ton="doux" style={{ textAlign: "center", maxWidth: 300 }}>
          Je réponds à partir de ton cours, et je te dis quand il n&apos;en parle pas.
        </Texte>
      </View>
      <View style={{ gap: 2 }}>
        {suggestions.map(({ libelle, icone: Icone, action }) => (
          <Pressable
            key={libelle}
            accessibilityRole="button"
            onPress={action}
            style={({ pressed }) => [styles.suggestion, pressed && { backgroundColor: c.bulle }]}
          >
            <Icone size={20} color={c.doux} strokeWidth={1.8} />
            <Texte style={{ fontSize: 15 }}>{libelle}</Texte>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function MenuPlus({
  coursChoisi,
  onPhoto,
  onCopie,
  onPassage,
  onFichier,
}: {
  coursChoisi: boolean;
  onPhoto: () => void;
  onCopie: () => void;
  onPassage: () => void;
  onFichier: () => void;
}) {
  const c = useCouleurs();
  const [ouvert, setOuvert] = useState(false);
  const elements = [
    { libelle: "Prendre une photo", icone: Camera, action: onPhoto },
    { libelle: "Corriger ma copie", icone: PenLine, action: onCopie },
    {
      libelle: "Joindre un passage du cours",
      icone: BookOpen,
      action: onPassage,
      desactive: !coursChoisi,
    },
    { libelle: "Importer un fichier", icone: FileText, action: onFichier },
  ];

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Joindre"
        onPress={() => setOuvert(true)}
        style={[styles.plus, ouvert && { backgroundColor: c.eclatFond }]}
      >
        <View style={{ transform: [{ rotate: ouvert ? "45deg" : "0deg" }] }}>
          <Plus size={22} color={c.encre} />
        </View>
      </Pressable>

      <Modal transparent visible={ouvert} animationType="fade" onRequestClose={() => setOuvert(false)}>
        <Pressable style={styles.voile} onPress={() => setOuvert(false)} accessibilityLabel="Fermer">
          <SafeAreaView edges={["bottom"]} style={{ width: "100%" }}>
            <View style={[styles.menu, { backgroundColor: c.carte, borderColor: c.trait }]}>
              {elements.map(({ libelle, icone: Icone, action, desactive }) => (
                <Pressable
                  key={libelle}
                  accessibilityRole="menuitem"
                  disabled={desactive}
                  onPress={() => {
                    setOuvert(false);
                    action();
                  }}
                  style={({ pressed }) => [
                    styles.element,
                    pressed && { backgroundColor: c.bulle },
                    desactive && { opacity: 0.45 },
                  ]}
                >
                  <Icone size={20} color={c.doux} strokeWidth={1.8} />
                  <View>
                    <Texte style={{ fontSize: 15 }}>{libelle}</Texte>
                    {desactive && <Texte ton="petit">Choisis d&apos;abord un cours</Texte>}
                  </View>
                </Pressable>
              ))}
            </View>
          </SafeAreaView>
        </Pressable>
      </Modal>
    </>
  );
}

function ChoixPassage({
  sections,
  onChoisir,
  onFermer,
}: {
  sections: Section[] | null;
  onChoisir: (section: Section) => void;
  onFermer: () => void;
}) {
  const c = useCouleurs();
  return (
    <View style={[styles.passages, { backgroundColor: c.carte, borderColor: c.trait }]}>
      <View style={styles.passagesEntete}>
        <Texte ton="fort" style={{ fontSize: 14 }}>
          Quel passage du cours ?
        </Texte>
        <Pressable onPress={onFermer} accessibilityLabel="Fermer" hitSlop={10}>
          <X size={16} color={c.encre} />
        </Pressable>
      </View>
      {sections === null ? (
        <Texte ton="doux" style={styles.passagesNote}>
          Chargement du plan…
        </Texte>
      ) : sections.length === 0 ? (
        <Texte ton="doux" style={styles.passagesNote}>
          Ce cours n&apos;a pas encore de plan. Pose ta question directement.
        </Texte>
      ) : (
        <ScrollView style={{ maxHeight: 240 }} contentContainerStyle={{ padding: 6 }}>
          {sections.map((section) => (
            <Pressable
              key={section.index}
              onPress={() => onChoisir(section)}
              style={({ pressed }) => [styles.passage, pressed && { backgroundColor: c.bulle }]}
            >
              <Texte style={{ fontSize: 14 }}>{section.titre}</Texte>
              {section.chemin && section.chemin !== section.titre ? (
                <Texte ton="petit" numberOfLines={1}>
                  {section.chemin}
                </Texte>
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

/** Une copie partie à la correction : on attend son verdict, sans bloquer le chat. */
function CopieEnCorrection({
  correctionId,
  apercu,
}: {
  correctionId: string;
  apercu: string | null;
}) {
  const c = useCouleurs();
  const [copie, setCopie] = useState<Correction | null>(null);

  useEffect(() => {
    let vivant = true;
    let minuteur: ReturnType<typeof setTimeout>;
    async function verifier() {
      try {
        const resultat = await api.get<Correction>(`/corrections/${correctionId}`);
        if (!vivant) return;
        setCopie(resultat);
        if (resultat.statut === "en_cours") minuteur = setTimeout(verifier, ATTENTE_COPIE_MS);
      } catch {
        if (vivant) minuteur = setTimeout(verifier, ATTENTE_COPIE_MS * 2);
      }
    }
    verifier();
    return () => {
      vivant = false;
      clearTimeout(minuteur);
    };
  }, [correctionId]);

  const enCours = !copie || copie.statut === "en_cours";
  const nb = copie?.erreurs.length ?? 0;

  return (
    <View style={{ gap: 8 }}>
      <SignatureProf />
      <View style={[styles.copie, { backgroundColor: c.carte, borderColor: c.trait }]}>
        {apercu ? (
          <Image source={{ uri: apercu }} style={styles.apercu} contentFit="cover" accessibilityLabel="Ta copie" />
        ) : null}
        <View style={{ flex: 1, gap: 6 }}>
          {enCours ? (
            <Texte ton="doux">Je corrige ta copie, ça prend une minute…</Texte>
          ) : copie.statut === "corrigee" ? (
            <>
              <Texte ton="fort" style={{ fontSize: 15 }}>
                {copie.note_globale !== null ? `${copie.note_globale}/20 · ` : ""}
                {nb === 0
                  ? "aucune faute relevée"
                  : `${nb} faute${nb > 1 ? "s" : ""} relevée${nb > 1 ? "s" : ""}`}
              </Texte>
              {copie.appreciation ? (
                <Texte ton="doux" numberOfLines={3} style={{ fontSize: 14 }}>
                  {copie.appreciation}
                </Texte>
              ) : null}
              <Pressable onPress={() => router.push(`/copie/${copie.id}`)}>
                <Texte style={{ fontSize: 14, fontFamily: POLICES.moyen, color: c.eclat }}>
                  Voir chaque faute expliquée
                </Texte>
              </Pressable>
            </>
          ) : (
            <Texte ton="doux">
              {copie.statut === "illisible"
                ? "Je n'arrive pas à lire cette copie. Reprends la photo bien à plat, avec plus de lumière."
                : "La correction a échoué. Réessaie dans un instant."}
            </Texte>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  entete: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 6,
  },
  fil: { padding: 16, paddingBottom: 8, gap: 20 },
  puces: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  accroche: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 16 },
  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 50,
    paddingHorizontal: 8,
    borderRadius: 16,
  },
  plus: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  voile: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(22,20,31,0.35)" },
  menu: { margin: 12, borderRadius: 24, borderWidth: 1, padding: 8 },
  element: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  passages: { marginHorizontal: 12, marginBottom: 8, borderRadius: 24, borderWidth: 1, overflow: "hidden" },
  passagesEntete: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 4,
  },
  passagesNote: { paddingHorizontal: 16, paddingBottom: 14, fontSize: 14 },
  passage: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  copie: { flexDirection: "row", gap: 12, borderWidth: 1, borderRadius: 18, padding: 12 },
  apercu: { width: 64, height: 80, borderRadius: 10 },
});
