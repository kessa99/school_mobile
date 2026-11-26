import {
  ACompleter,
  Fort,
  Liste,
  PageLegale,
  Paragraphe,
  Section,
} from "@/components/compte-page-legale";
import { VERSION_CGU } from "@/lib/legal";
import { MARQUE } from "@/lib/theme";

/*
 * Portage de school_front/src/app/confidentialite/page.tsx — même texte, à
 * garder en phase.
 *
 * Modèle de base à compléter puis à faire relire. Il décrit ce que le code fait
 * réellement : toute nouvelle donnée collectée, tout nouveau prestataire doit
 * y être ajouté, avec une nouvelle version.
 */
export default function PageConfidentialite() {
  return (
    <PageLegale titre="Politique de confidentialité" version={VERSION_CGU}>
      <Paragraphe>
        Cette page dit quelles données {MARQUE} collecte, pourquoi, avec qui elles sont
        partagées, et ce que tu peux faire pour les consulter ou les effacer.
      </Paragraphe>

      <Section titre="1. Responsable du traitement">
        <Paragraphe>
          <ACompleter>nom ou raison sociale, adresse</ACompleter>. Pour toute question sur
          tes données : <ACompleter>adresse e-mail dédiée</ACompleter>.
        </Paragraphe>
      </Section>

      <Section titre="2. Ce que nous collectons">
        <Liste
          elements={[
            <>
              <Fort>Ton compte</Fort> : adresse e-mail, prénom, mot de passe (jamais en
              clair : seulement son empreinte), et, si tu les utilises, ton identifiant Google
              ou Telegram.
            </>,
            <>
              <Fort>Ton profil</Fort> : ton pays (obligatoire), et si tu les donnes ta ville,
              ta situation (élève, étudiant, en activité…), ton domaine et ton objectif.
            </>,
            <>
              <Fort>Ce que tu déposes et produis</Fort> : tes documents et copies, les
              questions qui en sont tirées, tes réponses, les explications demandées.
            </>,
            <>
              <Fort>Ton usage</Fort> : dates de tes réponses, rythme de révision choisi,
              ce qui est nécessaire pour te reposer les bonnes questions au bon moment.
            </>,
          ]}
        />
      </Section>

      <Section titre="3. Pourquoi">
        <Liste
          elements={[
            <>Te fournir le service : lire tes cours, te poser des questions, te corriger.</>,
            <>
              Comprendre qui utilise le service et d&apos;où, à partir de chiffres agrégés (par
              exemple : combien d&apos;étudiants par pays), pour l&apos;améliorer et concevoir des
              offres adaptées, y compris payantes.
            </>,
            <>Assurer la sécurité du service et prévenir les abus.</>,
          ]}
        />
        <Paragraphe>
          <Fort>Nous ne vendons pas tes données</Fort> et ne les utilisons pas pour de la
          publicité ciblée.
        </Paragraphe>
      </Section>

      <Section titre="4. Avec qui elles sont partagées">
        <Paragraphe>Uniquement avec les prestataires nécessaires au service, pour ce seul usage :</Paragraphe>
        <Liste
          elements={[
            <>
              l&apos;hébergeur du service : <ACompleter>nom et pays</ACompleter> ;
            </>,
            <>
              les fournisseurs des modèles d&apos;intelligence artificielle qui lisent tes
              documents et produisent questions et explications (accès via OpenRouter et
              OpenAI) ;
            </>,
            <>le service de stockage des fichiers déposés (Cloudinary), s&apos;il est utilisé ;</>,
            <>Google et Telegram, seulement si tu choisis de te connecter par eux.</>,
          ]}
        />
        <Paragraphe>
          Certains de ces prestataires sont situés hors de ton pays, notamment aux
          États-Unis. <ACompleter>garanties encadrant ces transferts</ACompleter>
        </Paragraphe>
      </Section>

      <Section titre="5. Combien de temps">
        <Paragraphe>
          Tes données sont gardées tant que ton compte existe. Après sa suppression, elles
          sont effacées sous <ACompleter>délai</ACompleter>, sauf obligation légale de
          conservation.
        </Paragraphe>
      </Section>

      <Section titre="6. Tes droits">
        <Paragraphe>
          Tu peux accéder à tes données, les corriger (la plupart depuis ta page Profil),
          les faire effacer, t&apos;opposer à certains traitements et en demander une copie,
          en écrivant à <ACompleter>adresse e-mail</ACompleter>. Tu peux aussi saisir
          l&apos;autorité de protection des données de ton pays, par exemple l&apos;IPDCP au
          Togo ou la CNIL en France.
        </Paragraphe>
      </Section>

      <Section titre="7. Cookies">
        <Paragraphe>
          Un seul cookie, nécessaire : celui qui te garde connecté. Ton choix de thème
          (clair ou nuit) est retenu dans ton navigateur. Aucun cookie publicitaire, aucun
          outil de pistage.
        </Paragraphe>
      </Section>

      <Section titre="8. Mineurs">
        <Paragraphe>
          Le service s&apos;adresse aussi à des élèves mineurs. En dessous de{" "}
          <ACompleter>âge applicable</ACompleter> ans, l&apos;accord d&apos;un parent ou d&apos;un
          tuteur est requis, et celui-ci peut exercer les droits ci-dessus.
        </Paragraphe>
      </Section>

      <Section titre="9. Sécurité">
        <Paragraphe>
          Les échanges sont chiffrés, les mots de passe ne sont jamais conservés en clair,
          et l&apos;accès aux données est limité à ce qui est nécessaire au service.
        </Paragraphe>
      </Section>
    </PageLegale>
  );
}
