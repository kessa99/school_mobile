/**
 * Le rythme des questions — portage de school_front/src/app/(app)/rythme/page.tsx,
 * avec, à la place des notifications du navigateur, celles de ce téléphone.
 */

import { Bell, BellOff, Minus, Plus } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from "react-native";

import {
  afficher as afficherReveil,
  ouvrirReglageSuperposition,
  peutSuperposer,
  reveilDisponible,
} from "@reveil";

import { ChoixCours } from "@/components/choix-cours";
import { Ecran } from "@/components/ecran";
import { Chargement, Erreur } from "@/components/etats";
import { Bouton, Texte } from "@/components/ui";
import { BASE, ErreurApi, api } from "@/lib/api";
import { lireJeton } from "@/lib/jeton";
import { activer, desactiver, essayer, lireEtat, type EtatPush } from "@/lib/notifications";
import { POLICES, useCouleurs } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import type { Configuration, QuestionServie } from "@/types/api";

const JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

// Mêmes règles que le serveur : une demi-heure au moins entre deux envois.
const ECART_MIN_MINUTES = 30;
const ENVOIS_MAX = 12;

function envoisPossibles(debut: number, fin: number): number {
  const minutes = Math.max(fin - debut, 0) * 60;
  return Math.min(ENVOIS_MAX, Math.floor(minutes / ECART_MIN_MINUTES) + 1);
}

/** Les heures d'envoi, également espacées de l'heure de début à celle de fin. */
function creneaux(debut: number, fin: number, envois: number): string[] {
  const minutes =
    envois <= 1 || fin <= debut
      ? [debut * 60]
      : Array.from({ length: envois }, (_, i) =>
          Math.round(debut * 60 + (i * (fin - debut) * 60) / (envois - 1)),
        );
  return minutes.map((m) => {
    const h = Math.floor(m / 60);
    const mn = m % 60;
    return mn ? `${h} h ${String(mn).padStart(2, "0")}` : `${h} h`;
  });
}

const MODES: { valeur: Configuration["mode_envoi"]; libelle: string }[] = [
  { valeur: "regulier", libelle: "Heures fixes" },
  { valeur: "aleatoire", libelle: "Au hasard" },
];

const HEURES = Array.from({ length: 24 }, (_, h) => ({ valeur: String(h), libelle: `${h} h` }));
const NOMBRES = [1, 2, 3, 5].map((n) => ({
  valeur: String(n),
  libelle: n === 1 ? "1 question" : `${n} questions`,
}));

export default function Rythme() {
  const { donnees, chargement, erreur, recharger } = useApi<Configuration>("/config");
  return (
    <Ecran titre="Rythme">
      {chargement ? (
        <View style={{ padding: 16 }}>
          <Chargement lignes={3} />
        </View>
      ) : erreur ? (
        <View style={{ padding: 16 }}>
          <Erreur message={erreur} onReessayer={recharger} />
        </View>
      ) : donnees ? (
        <Formulaire initiale={donnees} />
      ) : null}
    </Ecran>
  );
}

/** Le formulaire tient son propre brouillon, monté une fois la configuration chargée. */
function Formulaire({ initiale }: { initiale: Configuration }) {
  const c = useCouleurs();
  const [config, setBrouillon] = useState<Configuration>(initiale);
  const [envoi, setEnvoi] = useState(false);
  const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);

  const heuresIncoherentes = config.heure_debut >= config.heure_fin;
  const maximum = envoisPossibles(config.heure_debut, config.heure_fin);
  const tropDEnvois = config.envois_par_jour > maximum;
  const heures = creneaux(config.heure_debut, config.heure_fin, config.envois_par_jour);

  function modifier(champs: Partial<Configuration>) {
    setBrouillon((actuel) => ({ ...actuel, ...champs }));
    setRetour(null);
  }

  function basculerJour(index: number) {
    const enPause = config.jours_pause.includes(index);
    modifier({
      jours_pause: enPause
        ? config.jours_pause.filter((j) => j !== index)
        : [...config.jours_pause, index].sort(),
    });
  }

  async function enregistrer() {
    setEnvoi(true);
    try {
      await api.put<Configuration>("/config", {
        envois_par_jour: config.envois_par_jour,
        mode_envoi: config.mode_envoi,
        notif_questions: config.notif_questions,
        notif_cours: config.notif_cours,
        notif_copies: config.notif_copies,
        nb_questions_par_envoi: config.nb_questions_par_envoi,
        heure_debut: config.heure_debut,
        heure_fin: config.heure_fin,
        jours_pause: config.jours_pause,
        actif: config.actif,
      });
      setRetour({ ok: true, texte: "Rythme enregistré." });
    } catch (exception) {
      setRetour({
        ok: false,
        texte: exception instanceof ErreurApi ? exception.message : "L'enregistrement a échoué.",
      });
    } finally {
      setEnvoi(false);
    }
  }

  const carte = [styles.carte, { backgroundColor: c.carte, borderColor: c.trait }];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Texte ton="doux" style={{ fontSize: 14 }}>
        Combien de fois par jour, à quelles heures, et combien de questions à chaque fois.
      </Texte>

      <View style={carte}>
        <View style={styles.ligne}>
          <View style={{ flex: 1, gap: 2 }}>
            <Texte ton="fort" style={{ fontSize: 15 }}>
              Recevoir des questions
            </Texte>
            <Texte ton="petit">{config.actif ? "Les envois sont en cours." : "Tout est en pause."}</Texte>
          </View>
          <Switch
            accessibilityLabel="Recevoir des questions"
            value={config.actif}
            onValueChange={(actif) => modifier({ actif })}
            trackColor={{ true: c.eclat }}
          />
        </View>

        <View style={{ gap: 6 }}>
          <Texte ton="fort" style={{ fontSize: 14 }}>
            Envois par jour
          </Texte>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Pressable
              accessibilityLabel="Un envoi de moins"
              disabled={config.envois_par_jour <= 1}
              onPress={() => modifier({ envois_par_jour: config.envois_par_jour - 1 })}
              style={[styles.pas, { borderColor: c.trait, opacity: config.envois_par_jour <= 1 ? 0.4 : 1 }]}
            >
              <Minus size={18} color={c.encre} />
            </Pressable>
            <Texte style={{ minWidth: 32, textAlign: "center", fontFamily: POLICES.gras, fontSize: 18 }}>
              {config.envois_par_jour}
            </Texte>
            <Pressable
              accessibilityLabel="Un envoi de plus"
              disabled={config.envois_par_jour >= maximum}
              onPress={() => modifier({ envois_par_jour: config.envois_par_jour + 1 })}
              style={[
                styles.pas,
                { borderColor: c.trait, opacity: config.envois_par_jour >= maximum ? 0.4 : 1 },
              ]}
            >
              <Plus size={18} color={c.encre} />
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Texte ton="fort" style={{ fontSize: 14 }}>
            Questions par envoi
          </Texte>
          <View style={{ alignItems: "flex-start" }}>
            <ChoixCours
              titre="Questions par envoi"
              valeur={String(config.nb_questions_par_envoi)}
              onChange={(v) => modifier({ nb_questions_par_envoi: Number(v) })}
              options={NOMBRES}
            />
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Texte ton="fort" style={{ fontSize: 14 }}>
            Premier et dernier envoi
          </Texte>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <ChoixCours
              titre="Heure de début"
              valeur={String(config.heure_debut)}
              onChange={(v) => modifier({ heure_debut: Number(v) })}
              options={HEURES}
            />
            <Texte ton="doux">à</Texte>
            <ChoixCours
              titre="Heure de fin"
              valeur={String(config.heure_fin)}
              onChange={(v) => modifier({ heure_fin: Number(v) })}
              options={HEURES}
            />
          </View>
          {heuresIncoherentes ? (
            <Texte ton="petit" style={{ color: c.echec }}>
              L&apos;heure de début doit précéder l&apos;heure de fin.
            </Texte>
          ) : tropDEnvois ? (
            <Texte ton="petit" style={{ color: c.echec }}>
              De {config.heure_debut} h à {config.heure_fin} h, {maximum} envois au plus : il faut une
              demi-heure entre deux envois.
            </Texte>
          ) : (
            <View style={{ gap: 10 }}>
              <View accessibilityRole="radiogroup" style={[styles.modes, { borderColor: c.trait }]}>
                {MODES.map(({ valeur, libelle }) => {
                  const choisi = config.mode_envoi === valeur;
                  return (
                    <Pressable
                      key={valeur}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: choisi }}
                      onPress={() => modifier({ mode_envoi: valeur })}
                      style={[styles.mode, choisi && { backgroundColor: c.encre }]}
                    >
                      <Texte style={{ fontSize: 13, fontFamily: POLICES.moyen, color: choisi ? c.fond : c.doux }}>
                        {libelle}
                      </Texte>
                    </Pressable>
                  );
                })}
              </View>
              {config.mode_envoi === "regulier" ? (
                <View accessibilityLabel="Heures d'envoi" style={styles.heures}>
                  {heures.map((heure) => (
                    <View key={heure} style={[styles.heure, { backgroundColor: c.eclatFond }]}>
                      <Texte style={{ fontSize: 12, fontFamily: POLICES.moyen, color: c.eclatTexte }}>
                        {heure}
                      </Texte>
                    </View>
                  ))}
                </View>
              ) : (
                <Texte ton="petit">
                  {config.envois_par_jour === 1 ? "Un envoi" : `${config.envois_par_jour} envois`} à des
                  heures tirées au hasard entre {config.heure_debut} h et {config.heure_fin} h,
                  différentes chaque jour, à une demi-heure d&apos;écart au moins. De quoi ne jamais
                  savoir quand la question tombe.
                </Texte>
              )}
              <Texte ton="petit">Heure locale ({config.fuseau}).</Texte>
            </View>
          )}
        </View>

        <View style={{ gap: 8 }}>
          <Texte ton="fort" style={{ fontSize: 14 }}>
            Jours de pause
          </Texte>
          <View style={styles.heures}>
            {JOURS.map((jour, index) => {
              const enPause = config.jours_pause.includes(index);
              return (
                <Pressable
                  key={jour}
                  accessibilityRole="button"
                  accessibilityState={{ selected: enPause }}
                  onPress={() => basculerJour(index)}
                  style={[
                    styles.jour,
                    enPause
                      ? { backgroundColor: c.encre, borderColor: c.encre }
                      : { borderColor: c.trait },
                  ]}
                >
                  <Texte style={{ fontSize: 13, fontFamily: POLICES.moyen, color: enPause ? c.fond : c.doux }}>
                    {jour.slice(0, 3)}
                  </Texte>
                </Pressable>
              );
            })}
          </View>
          <Texte ton="petit">Aucune question les jours sélectionnés.</Texte>
        </View>
      </View>

      <SectionNotifications
        reglages={{
          notif_questions: config.notif_questions,
          notif_cours: config.notif_cours,
          notif_copies: config.notif_copies,
        }}
        onChange={modifier}
      />

      {retour && (
        <Texte ton="petit" style={{ color: retour.ok ? c.pret : c.echec }}>
          {retour.texte}
        </Texte>
      )}
      <Bouton
        libelle={envoi ? "Enregistrement…" : "Enregistrer"}
        onPress={enregistrer}
        disabled={envoi || heuresIncoherentes || tropDEnvois}
      />
    </ScrollView>
  );
}

type Reglages = Pick<Configuration, "notif_questions" | "notif_cours" | "notif_copies">;

const TYPES: { champ: keyof Reglages; libelle: string; detail?: string }[] = [
  {
    champ: "notif_questions",
    libelle: "Une question, à chaque créneau",
    detail: "Aussi celles que tu avais ratées",
  },
  { champ: "notif_cours", libelle: "Un cours est prêt" },
  { champ: "notif_copies", libelle: "Une copie est corrigée" },
];

/**
 * Notifications sur ce téléphone — pendant de la section « Notifications sur
 * cet ordinateur » du web (school_front/src/components/section-notifications.tsx).
 */
function SectionNotifications({
  reglages,
  onChange,
}: {
  reglages: Reglages;
  onChange: (champs: Partial<Reglages>) => void;
}) {
  const c = useCouleurs();
  const [etat, setEtat] = useState<EtatPush | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [retour, setRetour] = useState<{ ok: boolean; texte: string } | null>(null);

  useEffect(() => {
    let vivant = true;
    lireEtat()
      .then((lu) => vivant && setEtat(lu))
      .catch(() => vivant && setEtat("non-supporte"));
    return () => {
      vivant = false;
    };
  }, []);

  async function agir(action: () => Promise<EtatPush | void>, succes?: string) {
    setOccupe(true);
    setRetour(null);
    try {
      const nouvel = await action();
      if (nouvel) setEtat(nouvel);
      if (succes) setRetour({ ok: true, texte: succes });
    } catch (exception) {
      setRetour({
        ok: false,
        texte: exception instanceof ErreurApi ? exception.message : "Ça n'a pas marché. Réessaie.",
      });
    } finally {
      setOccupe(false);
    }
  }

  if (etat === null) return null;

  return (
    <View style={[styles.carte, { backgroundColor: c.carte, borderColor: c.trait }]}>
      <View style={styles.ligne}>
        <View style={{ flex: 1, gap: 2 }}>
          <Texte ton="fort" style={{ fontSize: 15 }}>
            Notifications sur ce téléphone
          </Texte>
          {etat === "actif" && <Texte ton="petit">Activées</Texte>}
        </View>
        {etat === "actif" ? <Bell size={18} color={c.pret} /> : <BellOff size={18} color={c.discret} />}
      </View>

      {etat === "inactif" && (
        <>
          <Texte ton="doux" style={{ fontSize: 14 }}>
            Reçois tes questions à l&apos;heure prévue, même l&apos;app fermée. Rien d&apos;autre : pas
            de publicité, pas de rappel en pleine nuit.
          </Texte>
          <Bouton
            libelle={occupe ? "Un instant…" : "Activer sur ce téléphone"}
            disabled={occupe}
            onPress={() => agir(activer, "Notifications activées sur ce téléphone.")}
          />
          <Texte ton="petit">Le téléphone te demandera ton accord.</Texte>
        </>
      )}

      {etat === "actif" && (
        <>
          <View style={[styles.types, { borderColor: c.trait }]}>
            {TYPES.map(({ champ, libelle, detail }, index) => (
              <View
                key={champ}
                style={[styles.type, index > 0 && { borderTopWidth: 1, borderTopColor: c.trait }]}
              >
                <View style={{ flex: 1 }}>
                  <Texte style={{ fontSize: 14 }}>{libelle}</Texte>
                  {detail && <Texte ton="petit">{detail}</Texte>}
                </View>
                <Switch
                  accessibilityLabel={libelle}
                  value={reglages[champ]}
                  onValueChange={(valeur) => onChange({ [champ]: valeur })}
                  trackColor={{ true: c.eclat }}
                />
              </View>
            ))}
          </View>
          <Texte ton="petit">Ces choix s&apos;enregistrent avec ton rythme.</Texte>
          <Bouton
            variante="contour"
            libelle="M'envoyer une notification d'essai"
            disabled={occupe}
            onPress={() => agir(essayer, "Notification envoyée : regarde en haut de ton écran.")}
          />
          <Pressable
            disabled={occupe}
            onPress={() =>
              agir(async () => {
                await desactiver();
                return "inactif";
              }, "Notifications désactivées sur ce téléphone.")
            }
          >
            <Texte style={{ color: c.echec, fontSize: 14, textAlign: "center" }}>Désactiver ici</Texte>
          </Pressable>
        </>
      )}

      {etat === "bloque" && (
        <>
          <Texte ton="doux" style={{ fontSize: 14 }}>
            Le téléphone a refusé les notifications : on ne peut plus te les redemander d&apos;ici.
            Autorise-les dans les réglages du téléphone, puis reviens ici.
          </Texte>
          <Bouton variante="contour" libelle="Ouvrir les réglages" onPress={() => Linking.openSettings()} />
          <Bouton
            variante="contour"
            libelle="J'ai autorisé, vérifier"
            disabled={occupe}
            onPress={() => agir(lireEtat)}
          />
        </>
      )}

      {etat === "non-configure" && (
        <Texte ton="doux" style={{ fontSize: 14 }}>
          Les notifications ne sont pas encore branchées dans cette version de l&apos;app. Tes
          questions restent dans Réviser, à l&apos;heure prévue.
        </Texte>
      )}

      {etat === "non-supporte" && (
        <Texte ton="doux" style={{ fontSize: 14 }}>
          Cet appareil ne peut pas recevoir de notifications. Tes questions restent dans Réviser, à
          l&apos;heure prévue.
        </Texte>
      )}

      {/* La question par-dessus l'app en cours : indépendante du push, elle
          a sa propre autorisation (Android). */}
      {Platform.OS === "android" && reveilDisponible && !peutSuperposer() && (
        <View style={{ gap: 8 }}>
          <Texte ton="doux" style={{ fontSize: 14 }}>
            Pour que la question s&apos;affiche par-dessus ce que tu fais, et y reste jusqu&apos;à
            ta réponse, autorise « Afficher par-dessus les autres applis ».
          </Texte>
          <Bouton
            variante="contour"
            libelle="Autoriser l'affichage par-dessus"
            onPress={ouvrirReglageSuperposition}
          />
        </View>
      )}
      {__DEV__ && Platform.OS === "android" && reveilDisponible && (
        <Bouton
          variante="contour"
          libelle="Essayer la fenêtre (développement)"
          onPress={async () => {
            const question = await api.get<QuestionServie | null>("/revision/suivante");
            const jeton = await lireJeton();
            if (question && jeton) {
              afficherReveil(
                {
                  flashcard_id: question.flashcard_id,
                  enonce: question.enonce,
                  choix: question.choix,
                  titre_document: question.titre_document,
                },
                jeton,
                BASE,
              );
            }
          }}
        />
      )}

      {retour && (
        <Texte ton="petit" style={{ color: retour.ok ? c.pret : c.echec }}>
          {retour.texte}
        </Texte>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  carte: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 18 },
  ligne: { flexDirection: "row", alignItems: "center", gap: 12 },
  pas: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  modes: { flexDirection: "row", alignSelf: "flex-start", borderWidth: 1, borderRadius: 10, padding: 2 },
  mode: { borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  heures: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  heure: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  jour: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  types: { borderWidth: 1, borderRadius: 12 },
  type: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
});
