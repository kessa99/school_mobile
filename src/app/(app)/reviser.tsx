import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AttenteProf,
  BarreSaisie,
  BulleEleve,
  MessageProf,
  PuceAction,
  SignatureProf,
} from "@/components/chat";
import { ChoixCours } from "@/components/choix-cours";
import { BoutonTheme } from "@/components/bouton-theme";
import { Eclat, Filigrane } from "@/components/eclat";
import { Texte } from "@/components/ui";
import { ErreurApi, api } from "@/lib/api";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { Document, ExplicationProduite, QuestionServie, Verdict } from "@/types/api";

const TOUS = "tous";

function pluriel(nombre: number, mot: string): string {
  return `${nombre} ${nombre > 1 ? `${mot}s` : mot}`;
}

/** L'onglet Réviser : le choix du cours en haut, la conversation dessous. */
export default function Reviser() {
  const c = useCouleurs();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [cours, setCours] = useState<string>(TOUS);

  useEffect(() => {
    let vivant = true;
    api
      .get<Document[]>("/documents")
      .then((liste) => vivant && setDocuments(liste.filter((d) => d.ingestion?.statut === "pret")))
      .catch(() => undefined);
    return () => {
      vivant = false;
    };
  }, []);

  const titreCours = documents.find((d) => d.id === cours)?.titre ?? null;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.fond }}>
      <Filigrane />
      <View style={styles.entete}>
        <Eclat taille={28} />
        <View style={{ flex: 1, alignItems: "center" }}>
          {documents.length > 1 ? (
            <ChoixCours
              titre="Quel cours réviser ?"
              valeur={cours}
              onChange={setCours}
              options={[
                { valeur: TOUS, libelle: "Tous mes cours" },
                ...documents.map((d) => ({ valeur: d.id, libelle: d.titre })),
              ]}
            />
          ) : (
            <Texte style={{ fontFamily: POLICES.gras, fontSize: 15 }}>
              {titreCours ?? "Réviser"}
            </Texte>
          )}
        </View>
        {/* Dans le coin, à côté du filigrane : on voit l'éclipse basculer. */}
        <BoutonTheme />
      </View>
      {/* Changer de cours, c'est repartir de zéro : la clé remonte la conversation. */}
      <Revision
        key={cours}
        cours={cours === TOUS ? null : cours}
        titreCours={titreCours}
        onTousLesCours={() => setCours(TOUS)}
      />
    </SafeAreaView>
  );
}

type Message =
  | { id: number; role: "question"; question: QuestionServie; choisi?: number; verdict?: Verdict }
  | { id: number; role: "eleve"; texte: string; ton?: "juste" | "faux" }
  | { id: number; role: "indice"; texte: string }
  | { id: number; role: "verdict"; verdict: Verdict }
  | {
      id: number;
      role: "prof";
      texte: string;
      source?: string | null;
      page?: number | null;
      note?: boolean;
    }
  | { id: number; role: "fin" };

type SansId<T> = T extends unknown ? Omit<T, "id"> : never;

/**
 * La révision en conversation, comme sur le web : le prof pose la question,
 * l'élève répond (un choix ou ses mots), le prof juge et explique, puis la
 * suivante arrive dans le même fil.
 */
function Revision({
  cours,
  titreCours,
  onTousLesCours,
}: {
  cours: string | null;
  titreCours: string | null;
  onTousLesCours: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [courante, setCourante] = useState<QuestionServie | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [indiceMontre, setIndiceMontre] = useState(false);
  const [explique, setExplique] = useState(false);
  const [relances, setRelances] = useState(0);
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  // Vrai d'emblée : la première question se charge à l'ouverture.
  const [envoi, setEnvoi] = useState(true);

  const compteur = useRef(0);
  const fil = useRef<ScrollViewInstance>(null);

  const adresse = cours
    ? `/revision/suivante?document_id=${encodeURIComponent(cours)}`
    : "/revision/suivante";

  function ajouter(message: SansId<Message>): number {
    compteur.current += 1;
    const id = compteur.current;
    setMessages((liste) => [...liste, { ...message, id } as Message]);
    return id;
  }

  function modifier(id: number, changement: Partial<Message>) {
    setMessages((liste) =>
      liste.map((m) => (m.id === id ? ({ ...m, ...changement } as Message) : m)),
    );
  }

  function afficher(question: QuestionServie | null) {
    setCourante(question);
    setVerdict(null);
    setIndiceMontre(false);
    setExplique(false);
    setRelances(0);
    ajouter(question ? { role: "question", question } : { role: "fin" });
    setEnvoi(false);
  }

  function echec(exception: unknown) {
    ajouter({
      role: "prof",
      texte:
        exception instanceof ErreurApi
          ? exception.message
          : "Je n'arrive pas à charger ta question. Réessaie.",
      note: true,
    });
    setEnvoi(false);
  }

  function charger() {
    return api.get<QuestionServie | null>(adresse).then(afficher, echec);
  }

  useEffect(() => {
    let vivant = true;
    api.get<QuestionServie | null>(adresse).then(
      (question) => vivant && afficher(question),
      (exception) => vivant && echec(exception),
    );
    return () => {
      vivant = false;
    };
    // Une seule fois : changer de cours remonte le composant (`key`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function suivante() {
    setEnvoi(true);
    charger();
  }

  async function repondre(corps: { choix: number } | { texte: string }, libelle: string) {
    if (!courante || envoi) return;
    const question = courante;
    const idQuestion = messages.find(
      (m) => m.role === "question" && m.question.flashcard_id === question.flashcard_id,
    )?.id;
    if ("choix" in corps && idQuestion) modifier(idQuestion, { choisi: corps.choix });
    const idReponse = ajouter({ role: "eleve", texte: libelle });
    setTexte("");
    setErreur(null);
    setEnvoi(true);
    try {
      const resultat = await api.post<Verdict>(
        `/revision/${question.flashcard_id}/reponse`,
        corps,
      );
      setVerdict(resultat);
      if (idQuestion) modifier(idQuestion, { verdict: resultat });
      modifier(idReponse, { ton: resultat.est_correcte ? "juste" : "faux" });
      ajouter({ role: "verdict", verdict: resultat });
      setEnvoi(false);
    } catch (exception) {
      if (exception instanceof ErreurApi && exception.statut === 409) {
        // Répondue ailleurs entre-temps (sur le web, dans le bot) : on passe.
        ajouter({ role: "prof", texte: "Tu as déjà répondu à cette question.", note: true });
        charger();
        return;
      }
      if (idQuestion) modifier(idQuestion, { choisi: undefined });
      setMessages((liste) => liste.filter((m) => m.id !== idReponse));
      // Une réponse rédigée ne se perd pas : elle revient dans la barre.
      if ("texte" in corps) setTexte(corps.texte);
      setErreur(
        exception instanceof ErreurApi ? exception.message : "La réponse n'est pas partie. Réessaie.",
      );
      setEnvoi(false);
    }
  }

  async function montrerIndice() {
    if (!courante) return;
    setIndiceMontre(true);
    try {
      const resultat = await api.get<{ indice: string }>(
        `/revision/${courante.flashcard_id}/indice`,
      );
      ajouter({ role: "indice", texte: resultat.indice });
    } catch {
      ajouter({ role: "prof", texte: "Pas d'indice pour cette question.", note: true });
    }
  }

  async function expliquer() {
    if (!courante) return;
    setExplique(true);
    ajouter({ role: "eleve", texte: "Explique-moi" });
    setEnvoi(true);
    try {
      const resultat = await api.post<ExplicationProduite>(
        `/revision/${courante.flashcard_id}/explication`,
      );
      ajouter({
        role: "prof",
        texte: resultat.reponse ?? "Ton cours ne dit rien de plus sur ce point.",
        source: resultat.source,
        page: resultat.page,
        note: !resultat.reponse,
      });
      setRelances(resultat.trouvee ? resultat.relances_restantes : 0);
    } catch (exception) {
      ajouter({
        role: "prof",
        texte:
          exception instanceof ErreurApi
            ? exception.message
            : "Je n'arrive pas à t'expliquer pour l'instant.",
        note: true,
      });
    } finally {
      setEnvoi(false);
    }
  }

  async function relancer(question: string) {
    if (!courante || envoi) return;
    ajouter({ role: "eleve", texte: question });
    setTexte("");
    setEnvoi(true);
    try {
      const resultat = await api.post<ExplicationProduite>("/explications", {
        question,
        poursuivre: true,
        document_id: courante.document_id,
      });
      ajouter({
        role: "prof",
        texte: resultat.reponse ?? "Ton cours ne dit rien de plus sur ce point.",
        note: !resultat.reponse,
      });
      setRelances(resultat.trouvee ? resultat.relances_restantes : 0);
    } catch (exception) {
      ajouter({
        role: "prof",
        texte:
          exception instanceof ErreurApi ? exception.message : "Je n'arrive pas à te répondre.",
        note: true,
      });
      setRelances(0);
    } finally {
      setEnvoi(false);
    }
  }

  // Ce que la barre de saisie sert à faire, à cet instant.
  const attendEcrit = courante !== null && courante.choix === null && verdict === null;
  const enRelance = verdict !== null && relances > 0;
  const saisieOuverte = !envoi && (attendEcrit || enRelance);
  const placeholder = attendEcrit
    ? "Réponds avec tes mots"
    : enRelance
      ? "Une précision ?"
      : courante && verdict === null
        ? "Choisis ta réponse ci-dessus"
        : "Passe à la question suivante";

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior="padding"
    >
      <ScrollView
        ref={fil}
        style={{ flex: 1 }}
        contentContainerStyle={styles.fil}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => fil.current?.scrollToEnd({ animated: true })}
      >
        {messages.map((message) => (
          <Rendu
            key={message.id}
            message={message}
            active={
              message.role === "question" &&
              message.question.flashcard_id === courante?.flashcard_id &&
              verdict === null &&
              !envoi
            }
            onChoix={(index, libelle) => repondre({ choix: index }, libelle)}
            titreCours={titreCours}
            cours={cours}
          />
        ))}
        {envoi && <AttenteProf />}
        {!envoi && (
          <View style={styles.puces}>
            {courante && verdict === null && courante.a_un_indice && !indiceMontre && (
              <PuceAction libelle="Un indice ?" onPress={montrerIndice} />
            )}
            {verdict && (
              <>
                <PuceAction principale libelle="Question suivante" onPress={suivante} />
                {/* Seulement sur une erreur : c'est là que l'élève en a besoin,
                    et chaque explication se paie en tokens. */}
                {!verdict.est_correcte && !explique && (
                  <PuceAction libelle="Explique-moi" onPress={expliquer} />
                )}
                {enRelance && (
                  <PuceAction
                    libelle="Donne un autre exemple"
                    onPress={() => relancer("Donne un autre exemple")}
                  />
                )}
              </>
            )}
            {messages.at(-1)?.role === "fin" && cours && (
              <PuceAction libelle="Tous mes cours" onPress={onTousLesCours} />
            )}
          </View>
        )}
      </ScrollView>

      {erreur && (
        <Texte ton="petit" style={{ color: "#D92D20", textAlign: "center", paddingHorizontal: 16 }}>
          {erreur}
        </Texte>
      )}
      <BarreSaisie
        libelle={attendEcrit ? "Ta réponse" : "Ta question au prof"}
        valeur={texte}
        onChange={setTexte}
        onEnvoyer={() =>
          attendEcrit ? repondre({ texte: texte.trim() }, texte.trim()) : relancer(texte.trim())
        }
        peutEnvoyer={saisieOuverte && texte.trim().length >= (attendEcrit ? 1 : 3)}
        desactive={!attendEcrit && !enRelance}
        maxLength={attendEcrit ? 1500 : 1000}
        placeholder={placeholder}
        aide={
          enRelance
            ? `Encore ${pluriel(relances, "relance")} sur cette question`
            : "Celles que tu rates reviennent plus tôt"
        }
      />
    </KeyboardAvoidingView>
  );
}

function Rendu({
  message,
  active,
  onChoix,
  titreCours,
  cours,
}: {
  message: Message;
  active: boolean;
  onChoix: (index: number, libelle: string) => void;
  titreCours: string | null;
  cours: string | null;
}) {
  switch (message.role) {
    case "eleve":
      return <BulleEleve texte={message.texte} ton={message.ton} />;
    case "question":
      return <MessageQuestion message={message} active={active} onChoix={onChoix} />;
    case "indice":
      return <MessageProf texte={`Indice : ${message.texte}`} />;
    case "verdict":
      return <MessageVerdict verdict={message.verdict} />;
    case "prof":
      return (
        <MessageProf
          texte={message.texte}
          source={message.source}
          page={message.page}
          note={message.note}
        />
      );
    case "fin":
      return (
        <MessageProf
          texte={`${
            titreCours
              ? `Rien à réviser dans « ${titreCours} » pour l'instant.`
              : "Rien à réviser pour l'instant."
          } ${
            cours
              ? "Ce que tu as vu reviendra au bon moment. Choisis un autre cours, ou tous."
              : "Tes prochaines questions arrivent selon ton rythme. Dépose un autre cours pour en avoir davantage."
          }`}
        />
      );
  }
}

type EtatChoix = "neutre" | "juste" | "faux" | "attendu";

function etatDuChoix(index: number, choix: string, choisi?: number, verdict?: Verdict): EtatChoix {
  if (!verdict) return "neutre";
  if (index === choisi) return verdict.est_correcte ? "juste" : "faux";
  // Sur une erreur, la bonne réponse se montre à sa place, parmi les choix.
  if (!verdict.est_correcte && choix === verdict.reponse_attendue) return "attendu";
  return "neutre";
}

function MessageQuestion({
  message,
  active,
  onChoix,
}: {
  message: Extract<Message, { role: "question" }>;
  active: boolean;
  onChoix: (index: number, libelle: string) => void;
}) {
  const c = useCouleurs();
  const { question, choisi, verdict } = message;
  const tons: Record<EtatChoix, { fond: string; trait: string; encre: string }> = {
    neutre: { fond: c.carte, trait: c.trait, encre: c.encre },
    juste: { fond: c.pretFond, trait: c.pret, encre: c.pret },
    faux: { fond: c.echecFond, trait: c.echec, encre: c.echec },
    attendu: { fond: c.carte, trait: c.pret, encre: c.pret },
  };

  return (
    <View style={{ gap: 8 }}>
      <SignatureProf />
      <Texte ton="petit">
        {question.titre_document}
        {question.nb_essais > 0 ? " · déjà vue" : ""}
      </Texte>
      <Texte style={{ fontFamily: POLICES.moyen, fontSize: 16, lineHeight: 22 }}>
        {question.enonce}
      </Texte>
      {question.choix && (
        <View style={{ gap: 8, marginTop: 4 }}>
          {question.choix.map((choix, index) => {
            const etat = etatDuChoix(index, choix, choisi, verdict);
            const ton = tons[etat];
            const efface = !active && etat === "neutre" && choisi !== undefined;
            return (
              <Pressable
                key={index}
                accessibilityRole="button"
                disabled={!active}
                onPress={() => onChoix(index, choix)}
                style={({ pressed }) => [
                  styles.choix,
                  {
                    backgroundColor: pressed && active ? c.bulle : ton.fond,
                    borderColor: ton.trait,
                    borderStyle: etat === "attendu" ? "dashed" : "solid",
                    opacity: efface ? 0.55 : 1,
                  },
                ]}
              >
                <Texte style={{ fontSize: 15, color: ton.encre }}>{choix}</Texte>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function MessageVerdict({ verdict }: { verdict: Verdict }) {
  const c = useCouleurs();
  return (
    <View style={{ gap: 8 }}>
      <SignatureProf />
      <Texte
        style={{ fontFamily: POLICES.gras, fontSize: 15, color: verdict.est_correcte ? c.pret : c.echec }}
      >
        {verdict.est_correcte ? "C'est juste." : "Pas tout à fait."}
      </Texte>
      {verdict.reponse_attendue && (
        <Texte style={{ fontSize: 15 }}>
          <Texte style={{ fontSize: 15, color: c.doux }}>La réponse : </Texte>
          <Texte style={{ fontSize: 15, fontFamily: POLICES.gras }}>{verdict.reponse_attendue}</Texte>
        </Texte>
      )}
      {verdict.feedback && (
        <Texte style={{ fontSize: 15, lineHeight: 23 }}>{verdict.feedback}</Texte>
      )}
      {verdict.solution_ia && (
        <View style={[styles.mentionIa, { backgroundColor: c.attentionFond, borderColor: c.attention }]}>
          <Texte style={{ fontSize: 12, lineHeight: 17, color: c.attention }}>
            Solution proposée par l&apos;IA, faute de corrigé dans ton document : elle peut contenir
            une erreur.
          </Texte>
        </View>
      )}
      <Texte ton="petit" style={{ fontSize: 12 }}>
        {verdict.est_correcte
          ? `Elle revient dans ${pluriel(verdict.revient_dans_jours, "jour")}.`
          : "Elle revient vite, pour que ça rentre."}
      </Texte>
    </View>
  );
}

const styles = StyleSheet.create({
  entete: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 8 },
  fil: { padding: 16, paddingBottom: 8, gap: 20 },
  puces: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choix: { minHeight: 48, justifyContent: "center", borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 10 },
  mentionIa: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
});
