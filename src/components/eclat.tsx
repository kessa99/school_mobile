/**
 * Le logo : l'éclipse aux rayons pointus (toile Claude Design « Logo Éclipse »),
 * animée comme sur le web (school_front/src/app/globals.css, « éclipse »).
 *
 * Le jour, éclipse partielle : la lune mord le soleil en haut à droite. Au
 * passage à la nuit, la lune glisse au centre (éclipse totale), la couronne
 * tourne et s'étire en pâlissant, le soleil grossit un peu, puis une perle de
 * lumière s'allume au bord, une fois la lune posée.
 *
 * La lune est peinte de la couleur du fond (le web la découpe par un masque) :
 * un masque animé ne se redessine pas sur tous les Android.
 */

import { useEffect } from "react";
import { useColorScheme } from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Circle, G, Polygon } from "react-native-svg";

import { useCouleurs } from "@/lib/theme";

const CercleAnime = Animated.createAnimatedComponent(Circle);
const GroupeAnime = Animated.createAnimatedComponent(G);
const PolygoneAnime = Animated.createAnimatedComponent(Polygon);

const RAYONS = Array.from({ length: 12 }, (_, index) => ({
  angle: index * 30,
  long: index % 2 === 0,
}));

// La courbe et les durées du web.
const COURBE = Easing.bezier(0.65, 0, 0.25, 1);
const DUREE = 1100;

export function Eclat({ taille = 32, fond }: { taille?: number; fond?: string }) {
  const c = useCouleurs();
  const nuit = useColorScheme() === "dark";
  const reduit = useReducedMotion();
  const p = useSharedValue(nuit ? 1 : 0);
  const perle = useSharedValue(nuit ? 1 : 0);

  useEffect(() => {
    const duree = reduit ? 0 : DUREE;
    p.value = withTiming(nuit ? 1 : 0, { duration: duree, easing: COURBE });
    perle.value = nuit
      ? withDelay(reduit ? 0 : 850, withTiming(1, { duration: reduit ? 0 : 400 }))
      : withTiming(0, { duration: reduit ? 0 : 200 });
  }, [nuit, reduit, p, perle]);

  const couronne = useAnimatedProps(() => ({
    transform: [{ rotate: `${15 * p.value}deg` }, { scale: 1 + 0.12 * p.value }],
  }));
  const rayonLong = useAnimatedProps(() => ({
    fill: interpolateColor(p.value, [0, 1], ["#FF5A2C", "#FFD27A"]),
  }));
  const rayonCourt = useAnimatedProps(() => ({
    fill: interpolateColor(p.value, [0, 1], ["#FFC53D", "#EDE4D0"]),
  }));
  const soleil = useAnimatedProps(() => ({ r: 22 * (1 + 0.08 * p.value) }));
  const lune = useAnimatedProps(() => ({ cx: 15 * (1 - p.value), cy: -11 * (1 - p.value) }));
  const lumiere = useAnimatedProps(() => ({ r: 3.2 * perle.value, opacity: perle.value }));

  return (
    <Svg width={taille} height={taille} viewBox="-60 -60 120 120">
      <GroupeAnime animatedProps={couronne}>
        {RAYONS.map(({ angle, long }) => (
          <G key={angle} rotation={angle}>
            <PolygoneAnime
              points={long ? "0,-57 5,-30 -5,-30" : "0,-46 4,-30 -4,-30"}
              animatedProps={long ? rayonLong : rayonCourt}
            />
          </G>
        ))}
      </GroupeAnime>
      <CercleAnime cx={0} cy={0} animatedProps={soleil} fill="#FF5A2C" />
      <CercleAnime r={19.5} animatedProps={lune} fill={fond ?? c.fond} />
      <CercleAnime cx={15} cy={-15.5} animatedProps={lumiere} fill="#FFF4D6" />
    </Svg>
  );
}

/** L'avatar du prof : l'éclipse réduite à son croissant, sans rayons. */
export function Croissant({ taille = 20, fond }: { taille?: number; fond: string }) {
  return (
    <Svg width={taille} height={taille} viewBox="-60 -60 120 120">
      <Circle r="36" fill="#FF5A2C" />
      <Circle cx="23" cy="-17" r="29" fill={fond} />
    </Svg>
  );
}

/**
 * L'éclat en filigrane, grand et très pâle, en haut à droite — pendant de
 * school_front/src/components/filigrane.tsx. Il passe derrière tout et ne
 * capte aucun toucher.
 */
export function Filigrane() {
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: "absolute", top: 24, right: -112, opacity: 0.07 }}
    >
      <Eclat taille={416} />
    </Animated.View>
  );
}
