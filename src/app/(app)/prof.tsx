import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChatProf } from "@/components/chat-prof";
import { ChoixCours } from "@/components/choix-cours";
import { Filigrane } from "@/components/eclat";
import { api } from "@/lib/api";
import { useCouleurs } from "@/lib/theme";
import type { Document } from "@/types/api";

const TOUS = "tous";

/** L'onglet Prof — portage de school_front/src/app/(app)/prof/prof.tsx. */
export default function Prof() {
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

  // Un cours inconnu (supprimé, ou d'un autre compte) : on retombe sur tous.
  const choisi = documents.some((d) => d.id === cours) ? cours : null;

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: c.fond }}>
      <Filigrane />
      <ChatProf
        key={choisi ?? TOUS}
        documentId={choisi}
        selecteur={
          <ChoixCours
            titre="Cours interrogé"
            valeur={choisi ?? TOUS}
            onChange={setCours}
            options={[
              { valeur: TOUS, libelle: "Tous mes cours" },
              ...documents.map((d) => ({ valeur: d.id, libelle: d.titre })),
            ]}
          />
        }
      />
    </SafeAreaView>
  );
}
