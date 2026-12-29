import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { fmt } from '@/lib/nutrients';
import { niceDate, shift, useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';
import { T } from './ui';

const useWidth = () => {
  const [w, setW] = useState(0);
  return [w, (e: { nativeEvent: { layout: { width: number } } }) => setW(e.nativeEvent.layout.width)] as const;
};

export function DayBars({ days, today, goal }: { days: { day: string; kcal: number }[]; today: string; goal: number }) {
  const { pal } = useStore();
  const [w, onLayout] = useWidth();
  const H = 150;
  const list = Array.from({ length: 14 }, (_, i) => {
    const day = shift(today, i - 13);
    return { day, kcal: days.find((d) => d.day === day)?.kcal ?? 0 };
  });
  const max = Math.max(goal * 1.25, ...list.map((d) => d.kcal));
  const y = (v: number) => H - (v / max) * H;
  const step = w / 14;
  const got = list.filter((d) => d.kcal);
  return (
    <View onLayout={onLayout} accessible accessibilityLabel={`${got.length} days logged in the last 14. Average ${fmt(got.reduce((a, d) => a + d.kcal, 0) / (got.length || 1))} calories, target ${fmt(goal)}.`}>
      {w > 0 && <Svg width={w} height={H + 24}>
        {list.map((d, i) => <Rect key={d.day} x={i * step + 2} y={y(d.kcal)} width={step - 4} height={H - y(d.kcal)} fill={Math.abs(d.kcal - goal) <= goal * 0.1 ? pal.bar : C.edge} />)}
        <Line x1={0} x2={w} y1={y(goal)} y2={y(goal)} stroke={C.ink} strokeWidth={1.5} strokeDasharray="4 4" />
        <SvgText x={0} y={H + 18} fill={C.soft} fontSize={13} fontFamily={F.body}>2 weeks ago</SvgText>
        <SvgText x={w} y={H + 18} fill={C.soft} fontSize={13} fontFamily={F.body} textAnchor="end">Today</SvgText>
      </Svg>}
      <T v="small" color={C.soft}>The dashed line is your target, {fmt(goal)} kcal. Coloured bars finished within 10% of it.</T>
    </View>
  );
}

export function WeightLine({ data, goal }: { data: { day: string; kg: number }[]; goal: number | null }) {
  const { pal } = useStore();
  const [w, onLayout] = useWidth();
  const H = 150;
  const t0 = Date.parse(data[0].day);
  const span = Math.max(Date.parse(data[data.length - 1].day) - t0, 1);
  const all = [...data.map((d) => Number(d.kg)), ...(goal ? [goal] : [])];
  const lo = Math.min(...all) - 0.7;
  const hi = Math.max(...all) + 0.7;
  const px = (d: string) => 6 + ((Date.parse(d) - t0) / span) * (w - 12);
  const py = (k: number) => 8 + ((hi - k) / (hi - lo)) * (H - 16);
  const first = data[0];
  const last = data[data.length - 1];
  return (
    <View onLayout={onLayout} accessible accessibilityLabel={`Weight from ${first.kg} kg on ${niceDate(first.day)} to ${last.kg} kg on ${niceDate(last.day)}`}>
      {w > 0 && <Svg width={w} height={H + 24}>
        {goal && <Line x1={0} x2={w} y1={py(goal)} y2={py(goal)} stroke={C.soft} strokeWidth={1.5} strokeDasharray="4 4" />}
        {goal && <SvgText x={w} y={py(goal) - 7} fill={C.soft} fontSize={13} fontFamily={F.body} textAnchor="end">{`Goal ${goal} kg`}</SvgText>}
        <Polyline points={data.map((d) => `${px(d.day)},${py(Number(d.kg))}`).join(' ')} fill="none" stroke={pal.bar} strokeWidth={3} />
        {data.map((d) => <Circle key={d.day} cx={px(d.day)} cy={py(Number(d.kg))} r={data.length > 30 ? 2 : 4} fill={C.ink} />)}
        <SvgText x={0} y={H + 18} fill={C.soft} fontSize={13} fontFamily={F.body}>{`${first.kg} kg`}</SvgText>
        <SvgText x={w} y={H + 18} fill={C.ink} fontSize={13} fontFamily={F.mid} textAnchor="end">{`${last.kg} kg now`}</SvgText>
      </Svg>}
    </View>
  );
}
