/**
 * Un fil de questions au professeur — portage de
 * school_front/src/components/fil-explication.tsx.
 *
 * La première question ouvre un fil, les suivantes le poursuivent. Le serveur
 * borne les relances : passé la limite, il répond 409, et le fil se ferme ici aussi.
 */

import { useState } from "react";
import { TextInput, View } from "react-native";

import { ErreurApi, api } from "@/lib/api";
import { POLICES, useCouleurs } from "@/lib/theme";
import type { ExplicationProduite } from "@/types/api";

import { Bouton, Texte } from "./ui";

interface Echange {
  question: string;
  reponse: string;
}

const SANS_CONTEXTE =
  "Je ne trouve pas de quoi répondre dans tes cours. Reformule avec les mots de ton cours, ou dépose le cours concerné. Je préfère te le dire plutôt qu'inventer.";

export function FilExplication({
  invite = "Pose ta question…",
  onEchange,
}: {
  invite?: string;
  onEchange?: () => void;
}) {
  const c = useCouleurs();
  const [echanges, setEchanges] = useState<Echange[]>([]);
  const [question, setQuestion] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [ferme, setFerme] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const poursuivre = echanges.length > 0;

  async function demander() {
    const texte = question.trim();
    if (texte.length < 3 || envoi) return;
    setEnvoi(true);
    setErreur(null);
    try {
      const resultat = await api.post<ExplicationProduite>("/explications", {
        question: texte,
        poursuivre,
      });
      setEchanges((liste) => [...liste, { question: texte, reponse: resultat.reponse ?? SANS_CONTEXTE }]);
      setQuestion("");
      onEchange?.();
    } catch (exception) {
      const message =
        exception instanceof ErreurApi ? exception.message : "Je n'arrive pas à te répondre. Réessaie.";
      // Un fil épuisé ou un quota atteint ne se règle pas en réessayant.
      if (exception instanceof ErreurApi && (exception.statut === 409 || exception.statut === 429)) {
        setFerme(message);
      } else {
        setErreur(message);
      }
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      {echanges.map((echange, index) => (
        <View key={index} style={{ gap: 6 }}>
          <Texte style={{ fontFamily: POLICES.moyen, fontSize: 14 }}>{echange.question}</Texte>
          <Texte ton="doux" style={{ fontSize: 13, lineHeight: 20, backgroundColor: c.bulle, borderRadius: 10, padding: 10 }}>
            {echange.reponse}
          </Texte>
        </View>
      ))}
      {ferme ? (
        <Texte ton="petit">{ferme}</Texte>
      ) : (
        <View style={{ gap: 8 }}>
          <TextInput
            accessibilityLabel="Ta question"
            value={question}
            onChangeText={setQuestion}
            placeholder={poursuivre ? "Une précision ?" : invite}
            placeholderTextColor={c.discret}
            multiline
            maxLength={1000}
            editable={!envoi}
            style={{
              minHeight: 64,
              borderWidth: 1,
              borderColor: c.trait,
              borderRadius: 12,
              padding: 12,
              fontSize: 15,
              fontFamily: POLICES.texte,
              color: c.encre,
              backgroundColor: c.carte,
              textAlignVertical: "top",
            }}
          />
          {erreur && (
            <Texte ton="petit" style={{ color: c.echec }}>
              {erreur}
            </Texte>
          )}
          <Bouton
            libelle={envoi ? "Je réfléchis…" : poursuivre ? "Demander" : "Poser la question"}
            variante={poursuivre ? "contour" : "plein"}
            disabled={envoi || question.trim().length < 3}
            onPress={demander}
          />
        </View>
      )}
    </View>
  );
}
