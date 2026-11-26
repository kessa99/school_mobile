/**
 * Le logo : l'éclipse aux rayons pointus (toile Claude Design « Logo Éclipse »).
 *
 * Le jour, éclipse partielle : la lune mord le soleil et laisse un croissant.
 * La nuit, éclipse totale : il ne reste que l'anneau, et la couronne pâlit.
 * La lune ne se peint pas, elle découpe le soleil par un masque : le logo reste
 * juste sur n'importe quel fond.
 */

import { useId } from "react";
import { useColorScheme } from "react-native";
import Svg, { Circle, Defs, G, Mask, Polygon, Rect } from "react-native-svg";

const RAYONS = Array.from({ length: 12 }, (_, index) => ({
  angle: index * 30,
  long: index % 2 === 0,
}));

export function Eclat({ taille = 32 }: { taille?: number }) {
  const nuit = useColorScheme() === "dark";
  const masque = `eclipse-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <Svg width={taille} height={taille} viewBox="-60 -60 120 120">
      <Defs>
        <Mask id={masque} maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160">
          <Rect x="-80" y="-80" width="160" height="160" fill="white" />
          <Circle cx={nuit ? 0 : 15} cy={nuit ? 0 : -11} r="19.5" fill="black" />
        </Mask>
      </Defs>
      <G mask={`url(#${masque})`}>
        {RAYONS.map(({ angle, long }) => (
          <Polygon
            key={angle}
            points={long ? "0,-57 5,-30 -5,-30" : "0,-46 4,-30 -4,-30"}
            transform={`rotate(${angle})`}
            fill={long ? (nuit ? "#FFD27A" : "#FF5A2C") : nuit ? "#EDE4D0" : "#FFC53D"}
          />
        ))}
        <Circle r="22" fill="#FF5A2C" />
      </G>
      {nuit && <Circle cx="15" cy="-15.5" r="3.2" fill="#FFF4D6" />}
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
