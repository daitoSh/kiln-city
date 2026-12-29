import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { niceDate, shift, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';
import { T } from './ui';

const CELL = 14;
const STEP = 17;
const TOP = 20;
const WEEKS = 53;
const SHADE = [0, 0.3, 0.52, 0.76, 1];
const WHAT = ['Nothing logged', 'One meal logged', 'Two meals logged', 'Three or more meals logged', 'Three meals and protein target hit'];

export function Consistency() {
  const { home, pal } = useStore();
  const [days, setDays] = useState<Record<string, number> | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const box = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    supabase.rpc('consistency').then(({ data }) => data && setDays(Object.fromEntries((data as { day: string; level: number }[]).map((d) => [d.day, d.level]))));
  }, [home]);
  const today = home!.today;
  const cells = useMemo(() => {
    const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
    const start = shift(today, -(weekday + (WEEKS - 1) * 7));
    return Array.from({ length: (WEEKS - 1) * 7 + weekday + 1 }, (_, i) => ({ day: shift(start, i), x: Math.floor(i / 7) * STEP, y: TOP + (i % 7) * STEP }));
  }, [today]);
  const months = cells.filter((c, i) => c.y === TOP && (i === 0 ? false : c.day.slice(5, 7) !== cells[i - 7].day.slice(5, 7)));
  const total = days ? Object.keys(days).filter((d) => d >= cells[0].day).length : 0;
  const shown = pick ?? today;
  if (!days) return null;
  return (
    <View style={{ gap: 10 }}>
      <T><T v="bold">{total} {total === 1 ? 'day' : 'days'} logged</T> in the last year</T>
      <ScrollView ref={box} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => box.current?.scrollToEnd({ animated: false })} style={{ marginHorizontal: -20 }} contentContainerStyle={{ paddingHorizontal: 20 }}>
        <View accessible accessibilityLabel={`Consistency chart. ${total} days logged in the last year.`}
          onStartShouldSetResponder={() => true}
          onResponderRelease={(e) => {
            const { locationX: x, locationY: y } = e.nativeEvent;
            const c = cells[Math.floor(x / STEP) * 7 + Math.floor((y - TOP) / STEP)];
            if (c && y >= TOP && y < TOP + 7 * STEP) setPick(c.day);
          }}>
          <Svg width={WEEKS * STEP} height={TOP + 7 * STEP} pointerEvents="none">
            {months.map((m) => <SvgText key={m.day} x={m.x} y={13} fill={C.soft} fontSize={13} fontFamily={F.body}>{new Date(`${m.day}T00:00:00Z`).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}</SvgText>)}
            {cells.map((c) => {
              const l = days[c.day] ?? 0;
              return <Rect key={c.day} x={c.x + 1} y={c.y + 1} width={CELL} height={CELL} rx={2} fill={l ? pal.bar : C.dark} fillOpacity={l ? SHADE[l] : 1} stroke={c.day === shown ? C.ink : 'none'} strokeWidth={1.5} />;
            })}
          </Svg>
        </View>
      </ScrollView>
      <T v="small" color={C.soft}>{shown === today ? 'Today' : niceDate(shown)}: {WHAT[days[shown] ?? 0].toLowerCase()}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <T v="small" color={C.soft}>Less</T>
        {SHADE.map((o, i) => <View key={i} style={{ width: CELL, height: CELL, borderRadius: 2, backgroundColor: i ? pal.bar : C.dark, opacity: i ? o : 1 }} />)}
        <T v="small" color={C.soft}>More meals logged</T>
      </View>
    </View>
  );
}
