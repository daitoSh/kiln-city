import { useState } from 'react';
import { View } from 'react-native';
import { Skyline } from '@/components/skyline';
import { Button, Icon, Sheet, T } from '@/components/ui';
import { play } from '@/lib/feedback';
import { useStore, type District } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, PALETTES } from '@/lib/theme';

export default function Districts() {
  const { home, act, pal } = useStore();
  const [busy, setBusy] = useState('');
  if (!home) return null;
  const { districts, sparks, profile } = home;
  const next = districts.find((d) => !d.restored);
  const restore = async (d: District) => {
    setBusy(d.id);
    const { ok } = await act(() => supabase.rpc('restore_district', { district: d.id }), { quiet: true });
    if (ok) play('reward', profile.sound_on);
    setBusy('');
  };
  const equip = async (d: District) => {
    setBusy(d.id);
    const on = d.unlock_kind === 'theme' ? profile.theme === d.unlock_id : profile.gear === d.unlock_id;
    await act(() => supabase.rpc('equip', { kind: d.unlock_kind, item: on ? (d.unlock_kind === 'theme' ? 'alert' : null) : d.unlock_id }), { quiet: true });
    setBusy('');
  };
  return (
    <Sheet title="The city">
      <View style={{ backgroundColor: pal.sky, marginHorizontal: -20, paddingTop: 16 }}>
        <T v="bold" color={pal.on} style={{ paddingHorizontal: 20 }}>{sparks.toLocaleString('en-IN')} Sparks to spend</T>
        <Skyline restored={districts.filter((d) => d.restored).length} spark={0} pal={pal} height={190} />
      </View>
      {districts.map((d) => {
        const isNext = d.id === next?.id;
        const on = d.unlock_kind === 'theme' ? profile.theme === d.unlock_id : profile.gear === d.unlock_id;
        return (
          <View key={d.id} style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 16, gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <T v="title" color={d.restored || isNext ? C.ink : C.soft} style={{ flex: 1, fontSize: 24, lineHeight: 34 }}>{d.name}</T>
              {d.restored ? <Icon name="check" color={pal.accent} /> : isNext ? null : <Icon name="lock" color={C.soft} />}
            </View>
            {d.restored && <><T v="bold">{d.chapter}</T><T color={C.soft}>{d.story}</T></>}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {d.unlock_kind === 'theme' && <View style={{ width: 20, height: 20, borderRadius: 3, backgroundColor: PALETTES[d.unlock_id].sky }} />}
              <T v="small" color={C.soft} style={{ flex: 1 }}>{d.restored ? d.unlock_name : `Unlocks a chapter and ${d.unlock_name}`}</T>
              {!d.restored && !isNext && <T v="small" color={C.soft}>{d.cost.toLocaleString('en-IN')} Sparks</T>}
            </View>
            {d.restored && <Button kind="line" title={on ? (d.unlock_kind === 'theme' ? 'Back to Red alert' : 'Take off') : d.unlock_kind === 'theme' ? 'Use this sky' : 'Wear it'} busy={busy === d.id} onPress={() => equip(d)} style={{ minHeight: 48 }} />}
            {isNext && <Button title={sparks >= d.cost ? `Restore for ${d.cost} Sparks` : `${(d.cost - sparks).toLocaleString('en-IN')} more Sparks needed`} disabled={sparks < d.cost} busy={busy === d.id} onPress={() => restore(d)} />}
          </View>
        );
      })}
      <T v="small" color={C.soft}>Sparks come from logging, quests and bosses. They can’t be bought.</T>
    </Sheet>
  );
}
