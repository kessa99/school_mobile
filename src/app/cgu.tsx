import {
  ACompleter,
  Fort,
  LienLegal,
  Liste,
  PageLegale,
  Paragraphe,
  Section,
} from "@/components/compte-page-legale";
import { VERSION_CGU } from "@/lib/legal";
import { MARQUE } from "@/lib/theme";

/*
 * Portage de school_front/src/app/cgu/page.tsx — même texte, à garder en phase.
 *
 * Modèle de base, rédigé pour être complété puis relu par un juriste avant la
 * mise en ligne : les mentions [À COMPLÉTER] signalent ce qui manque. Changer
 * le texte de façon substantielle impose de changer VERSION_CGU (et CGU_VERSION
 * côté backend) : chacun sera alors invité à le réaccepter.
 */
export default function PageCgu() {
  return (
    <PageLegale titre="Conditions d'utilisation" version={VERSION_CGU}>
      <Paragraphe>
        Ces conditions encadrent l&apos;usage de {MARQUE}, un service qui t&apos;aide à
        apprendre à partir de tes propres documents : il en tire des fiches et des
        questions, te les repose au bon moment, et t&apos;explique tes erreurs. En créant
        un compte, tu les acceptes.
      </Paragraphe>

      <Section titre="1. Qui édite le service">
        <Paragraphe>
          Le service est édité par <ACompleter>nom ou raison sociale, forme juridique</ACompleter>,
          dont le siège est situé <ACompleter>adresse</ACompleter>, immatriculé sous le
          numéro <ACompleter>RCCM ou équivalent</ACompleter>. Directeur ou directrice de la
          publication : <ACompleter>nom</ACompleter>. Contact :{" "}
          <ACompleter>adresse e-mail</ACompleter>.
        </Paragraphe>
        <Paragraphe>
          Le service est hébergé par <ACompleter>nom, adresse et pays de l&apos;hébergeur</ACompleter>.
        </Paragraphe>
      </Section>

      <Section titre="2. Ton compte">
        <Liste
          elements={[
            <>Tu t&apos;inscris avec une adresse e-mail, avec Google, ou depuis Telegram.</>,
            <>
              Tu donnes des informations exactes, notamment ton pays, et tu gardes ton mot de
              passe pour toi. Tout ce qui se fait depuis ton compte est réputé fait par toi.
            </>,
            <>
              Si tu as moins de <ACompleter>âge de la majorité numérique applicable</ACompleter> ans,
              l&apos;accord d&apos;un parent ou d&apos;un tuteur est nécessaire pour utiliser le service.
            </>,
            <>
              Tu peux demander la suppression de ton compte à tout moment en écrivant à{" "}
              <ACompleter>adresse e-mail</ACompleter>.
            </>,
          ]}
        />
      </Section>

      <Section titre="3. Ce que fait le service, et ses limites">
        <Paragraphe>
          Les fiches, les questions, les corrections et les explications sont produites
          automatiquement par une intelligence artificielle, à partir de tes documents et,
          pour certaines explications, de connaissances générales.{" "}
          <Fort>Elles peuvent contenir des erreurs.</Fort> Quand une solution est trouvée
          par l&apos;IA faute de corrigé dans ton document, elle est signalée comme telle.
        </Paragraphe>
        <Paragraphe>
          Le service est un outil de révision : il ne remplace ni un enseignant, ni un
          corrigé officiel, et ne garantit aucun résultat à un examen ou à un concours.
        </Paragraphe>
      </Section>

      <Section titre="4. Tes documents">
        <Liste
          elements={[
            <>
              Tu ne déposes que des documents que tu as le droit d&apos;utiliser : tes cours, tes
              copies, des sujets dont l&apos;usage personnel est permis.
            </>,
            <>
              Tes documents restent les tiens. Tu nous autorises seulement à les stocker et à
              les traiter pour te fournir le service : les lire, en tirer des questions, te les
              reposer, t&apos;expliquer.
            </>,
            <>
              Ils ne sont pas montrés aux autres utilisateurs. Si cela devait changer, ce ne
              serait qu&apos;avec ton accord explicite.
            </>,
          ]}
        />
      </Section>

      <Section titre="5. Usage correct">
        <Paragraphe>
          Tu n&apos;utilises pas le service pour déposer des contenus illicites, haineux ou qui
          portent atteinte aux droits d&apos;autrui, ni pour en perturber le fonctionnement
          (envois automatisés, contournement des limites, tentative d&apos;accès aux comptes
          des autres). En cas de manquement, le compte peut être suspendu.
        </Paragraphe>
      </Section>

      <Section titre="6. Gratuité et offres payantes">
        <Paragraphe>
          Réviser avec ses questions est gratuit. Des fonctions payantes pourront être
          proposées plus tard. Leur prix et leur contenu seront annoncés avant tout
          paiement, et <Fort>rien ne te sera jamais facturé sans ton accord</Fort>.
          Les conditions de vente qui s&apos;y appliqueront seront publiées à ce moment-là.
        </Paragraphe>
        <Paragraphe>
          Le service fixe des limites d&apos;usage raisonnables (nombre d&apos;explications, de
          dépôts, de corrections), qui peuvent évoluer.
        </Paragraphe>
      </Section>

      <Section titre="7. Disponibilité et responsabilité">
        <Paragraphe>
          Nous faisons de notre mieux pour que le service soit disponible et fiable, sans
          pouvoir le garantir en permanence. Pense à garder une copie de tes documents :
          le service n&apos;est pas un espace de sauvegarde.
        </Paragraphe>
      </Section>

      <Section titre="8. Tes données">
        <Paragraphe>
          Ce que nous collectons, pourquoi, et tes droits sont décrits dans la{" "}
          <LienLegal vers="/confidentialite">politique de confidentialité</LienLegal>.
        </Paragraphe>
      </Section>

      <Section titre="9. Modification des conditions">
        <Paragraphe>
          Ces conditions peuvent évoluer. La date en haut de page dit quelle version
          s&apos;applique. Si un changement est important, il te sera présenté à ta prochaine
          connexion, et tu devras l&apos;accepter pour continuer.
        </Paragraphe>
      </Section>

      <Section titre="10. Droit applicable">
        <Paragraphe>
          Ces conditions sont soumises au droit <ACompleter>pays</ACompleter>. En cas de
          désaccord, une solution amiable sera recherchée d&apos;abord ; à défaut, les
          tribunaux de <ACompleter>ville</ACompleter> seront compétents.
        </Paragraphe>
      </Section>
    </PageLegale>
  );
}
