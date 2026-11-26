import { Bientot, Ecran } from "@/components/ecran";

/** L'accueil — porté depuis school_front/src/app/(app)/tableau-de-bord/page.tsx. */
export default function Accueil() {
  return (
    <Ecran titre="Accueil">
      <Bientot detail="En cours de portage." />
    </Ecran>
  );
}
