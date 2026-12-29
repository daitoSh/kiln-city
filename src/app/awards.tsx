import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Badge } from '@/components/badge';
import { Bar, Sheet, T } from '@/components/ui';
import { fmt } from '@/lib/nutrients';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, RARITY } from '@/lib/theme';

type Award = { id: string; rarity: string; hidden: boolean; title: string; how: string; earned: boolean; seq: number | null; owners: number; progress: { now: number; goal: number } | null };
export default function Awards() {
  const { home, say } = useStore();
  const [list, setList] = useState<Award[] | null>(null);
  useEffect(() => {
    supabase.rpc('award_list').then(({ data, error }) => { if (error) say('Awards could not load. Try again.', 'error'); setList((data as Award[]) ?? []); });
  }, []);
  if (!home) return null;
  return (
    <Sheet title="Awards">
      <T color={C.soft}>Big awards count your total days, not days in a row. Two rest days a week never break a run, and a missed day only pauses things.</T>
      {!list ? <ActivityIndicator color={C.ink} /> : Object.entries(RARITY).map(([r, { label, color }]) => {
        const some = list.filter((a) => a.rarity === r);
        if (!some.length) return null;
        return (
          <View key={r} style={{ gap: 4 }}>
            <T v="title" color={color} style={{ fontSize: 24, lineHeight: 34 }}>{label}</T>
            {some.map((a) => (
              <View key={a.id} accessible accessibilityLabel={`${a.title}. ${a.how}. ${a.earned ? `Earned, number ${a.seq}` : 'Not earned'}. ${a.owners} percent of players have it`} style={{ flexDirection: 'row', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: C.line }}>
                <Badge rarity={r} id={a.id} locked={!a.earned} />
                <View style={{ flex: 1, gap: 3 }}>
                  <T v="bold">{a.title}{a.earned && r === 'mythic' ? `  #${a.seq}` : ''}</T>
                  <T color={C.soft}>{a.how}</T>
                  {a.progress && a.progress.goal > 1 && <View style={{ gap: 4, marginTop: 4 }}><Bar value={a.progress.now / a.progress.goal} height={6} color={color} label={`${a.title} progress`} /><T v="small" color={C.soft}>{fmt(Number(a.progress.now))} of {a.progress.goal}</T></View>}
                  <T v="small" color={C.soft}>{a.earned && r !== 'mythic' ? `You were #${a.seq}. ` : ''}{a.owners}% of players have this</T>
                </View>
              </View>
            ))}
          </View>
        );
      })}
    </Sheet>
  );
}
