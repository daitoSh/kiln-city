import { memo } from 'react';
import Svg, { G, Polygon, Rect } from 'react-native-svg';
import { C, type Palette } from '@/lib/theme';

const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const W = 390;
const H = 230;
type Building = { x: number; w: number; y: number; top: number; windows: { x: number; y: number; r: number }[] };
const rnd = seeded(41);
const BUILDINGS: Building[] = Array.from({ length: 10 }, (_, i) => {
  const x = i * 39;
  const w = 36 + (i % 3 === 0 ? 3 : 0);
  const h = [96, 142, 84, 128, 108, 150, 90, 134, 112, 158][i];
  const y = H - h;
  const windows = [];
  for (let wy = y + 28; wy < H - 10; wy += 12) for (let wx = x + 6; wx < x + w - 8; wx += 10) windows.push({ x: wx, y: wy, r: rnd() });
  return { x, w, y, top: i % 4, windows };
});
const FAR = Array.from({ length: 9 }, (_, i) => ({ x: i * 46 - 6, w: 32 + Math.floor(rnd() * 12), h: 110 + Math.floor(rnd() * 95) }));

function shape(b: Building, fixed: boolean) {
  const r = b.x + b.w;
  if (fixed) return b.top === 1 ? `${b.x},${H} ${b.x},${b.y + 14} ${r},${b.y} ${r},${H}` : `${b.x},${H} ${b.x},${b.y} ${r},${b.y} ${r},${H}`;
  return `${b.x},${H} ${b.x},${b.y + 8} ${b.x + b.w * 0.3},${b.y} ${b.x + b.w * 0.45},${b.y + 17} ${b.x + b.w * 0.7},${b.y + 8} ${r},${b.y + 24} ${r},${H}`;
}

export const Skyline = memo(function Skyline({ restored, spark, pal, height = 230 }: { restored: number; spark: number; pal: Palette; height?: number }) {
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" accessibilityRole="image" accessibilityLabel={`Skyline with ${restored} of 10 districts lit`}>
      {FAR.map((f, i) => <Rect key={i} x={f.x} y={H - f.h} width={f.w} height={f.h} fill={pal.far} />)}
      {BUILDINGS.map((b, i) => {
        const fixed = i < restored;
        const share = fixed ? 0.8 : i === restored ? spark * 0.6 : 0;
        return (
          <G key={i}>
            <Polygon points={shape(b, fixed)} fill={C.bg} />
            {fixed && b.top === 3 && <Rect x={b.x + b.w / 2 - 1} y={b.y - 22} width={2} height={22} fill={C.bg} />}
            {b.windows.map((w, j) => {
              const on = w.r < share;
              return on || w.r > 0.62 ? <Rect key={j} x={w.x} y={w.y} width={5} height={6} fill={on ? pal.lit : C.dark} /> : null;
            })}
          </G>
        );
      })}
    </Svg>
  );
});
