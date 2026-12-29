import Svg, { Path, Polygon, Rect } from 'react-native-svg';
import { C, RARITY } from '@/lib/theme';

const SHAPES: Record<string, string> = {
  common: '20,20 80,20 80,80 20,80', rare: '50,10 90,50 50,90 10,50', epic: '50,8 88,30 88,70 50,92 12,70 12,30',
  legendary: '50,4 62,22 84,16 78,38 96,50 78,62 84,84 62,78 50,96 38,78 16,84 22,62 4,50 22,38 16,16 38,22',
  mythic: '50,2 60,16 76,8 78,26 95,28 86,43 98,55 82,62 86,79 69,78 63,95 50,84 37,95 31,78 14,79 18,62 2,55 14,43 5,28 22,26 24,8 40,16',
};
export function Badge({ rarity, id, size = 56, locked }: { rarity: string; id: string; size?: number; locked?: boolean }) {
  const color = locked ? C.line : RARITY[rarity].color;
  const seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const ink = locked ? C.edge : C.bg;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <Polygon points={SHAPES[rarity]} fill={color} />
      {locked ? <Path d="M38 50h24v18H38zM42 50v-7a8 8 0 0 1 16 0v7" fill="none" stroke={ink} strokeWidth={5} /> : (
        <>
          <Polygon points="34,68 34,42 50,32 66,42 66,68" fill={ink} />
          {[0, 1, 2, 3].map((i) => <Rect key={i} x={39 + (i % 2) * 13} y={45 + Math.floor(i / 2) * 11} width={8} height={7} fill={(seed >> i) & 1 || i === seed % 4 ? color : ink} />)}
        </>
      )}
    </Svg>
  );
}

const GEAR: Record<string, string> = {
  lantern: 'M8 7h8v11H8zM10 7V4h4v3M7 21h10M12 10v5', boots: 'M8 3v11l-3 3v4h13v-4l-5-3V3zM8 8h5', gloves: 'M7 21v-8L5 9l2-1 2 3V4h2v6M11 4h2v6M13 5h2v6M15 7h2v8l-2 6z',
  mask: 'M4 6c5 2 11 2 16 0v5c0 5-4 9-8 10-4-1-8-5-8-10zM8 11h3M13 11h3', key: 'M8 4a5 5 0 1 0 .1 0M8 14v7M8 18h4M8 21h5',
};
export function Gear({ id, color, size = 24 }: { id: string; color: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} aria-hidden><Path d={GEAR[id]} /></Svg>;
}
