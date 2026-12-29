import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Chips, Field, Icon, Row, Sheet, T } from '@/components/ui';
import { tap } from '@/lib/feedback';
import { fmt, INFO, type Key, type Nutrients } from '@/lib/nutrients';
import { mealNow, useStore, type Supplement } from '@/lib/store';
import { overLimit, PRESETS } from '@/lib/supplements';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

export default function Supplements() {
  const { home, act, eaten, pills, pal } = useStore();
  const [adding, setAdding] = useState<(typeof PRESETS)[number] | null>(null);
  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [v, setV] = useState<Partial<Record<Key, string>>>({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  if (!home) return null;
  const list = home.supplements;
  const over = overLimit(eaten, pills);
  const start = (p: (typeof PRESETS)[number]) => { setAdding(p); setName(p.name === 'Other' ? '' : p.name); setDose(p.dose); setV({}); setNote(''); };
  const save = async () => {
    const n: Nutrients = {};
    for (const k of adding!.keys) {
      const s = v[k]?.replace(',', '.').trim();
      if (!s) continue;
      if (!(Number(s) >= 0 && Number(s) <= 10000)) return setNote(`Check ${INFO[k].label}.`);
      n[k] = Number(s);
    }
    if (!name.trim()) return setNote('Give it a name.');
    setBusy(true);
    const { ok } = await act(() => supabase.from('supplements').insert({ name: name.trim(), dose: dose.trim(), n }), { quiet: true });
    setBusy(false);
    if (ok) setAdding(null);
  };
  const toggle = (s: Supplement) => { tap(); act(() => supabase.rpc('take_supplement', { supplement: s.id, d: home.day, taken: !s.taken }), { quiet: true }); };

  if (adding) {
    return (
      <Sheet title={adding.name === 'Other' ? 'Add a supplement' : `Add ${adding.name.toLowerCase()}`} footer={<>{note ? <T accessibilityRole="alert" color={pal.accent}>{note}</T> : null}<View style={{ flexDirection: 'row', gap: 10 }}><Button kind="line" title="Back" style={{ flex: 1 }} onPress={() => setAdding(null)} /><Button title="Save" busy={busy} style={{ flex: 1 }} onPress={save} /></View></>}>
        <T color={C.soft}>{adding.tip}</T>
        <Field label="Name" value={name} onChangeText={setName} maxLength={40} />
        <Field label="Daily dose" value={dose} onChangeText={setDose} maxLength={30} />
        {adding.keys.length > 0 && <><T v="bold">In one dose</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{adding.keys.map((k) => <Field key={k} label={INFO[k].label} suffix={INFO[k].unit} style={{ width: '47%', flexGrow: 1 }} value={v[k] ?? ''} onChangeText={(t) => setV({ ...v, [k]: t })} keyboardType="decimal-pad" />)}</View>
          <T v="small" color={C.soft}>These count towards your daily nutrients. Leave blank anything the label doesn’t list.</T></>}
      </Sheet>
    );
  }
  return (
    <Sheet title="Supplements">
      {over.map((o) => <View key={o.key} style={{ backgroundColor: C.raised, borderRadius: 6, padding: 16, gap: 4 }}>
        <T v="bold">High {INFO[o.key].label.replace(/^(?!Vitamin)./, (x) => x.toLowerCase())} today</T>
        <T color={C.soft}>{fmt(o.amount)} {INFO[o.key].unit} is above the usual safe limit of {fmt(o.max)} {INFO[o.key].unit} a day for adults. If a doctor didn’t advise this dose, check with one before continuing.</T>
      </View>)}
      <View>
        {list.map((s) => (
          <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: C.line }}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: s.taken }} accessibilityLabel={`${s.name} taken`} onPress={() => toggle(s)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64 }}>
              <View style={{ width: 28, height: 28, borderWidth: 2, borderColor: C.ink, borderRadius: 3, backgroundColor: s.taken ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{s.taken && <Icon name="check" size={18} color={C.bg} />}</View>
              <View style={{ flex: 1 }}><T v="mid">{s.name}</T>{s.dose ? <T v="small" color={C.soft}>{s.dose}</T> : null}</View>
            </Pressable>
            {s.active && <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${s.name}`} onPress={() => act(() => supabase.from('supplements').update({ active: false }).eq('id', s.id), { quiet: true })} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={C.soft} /></Pressable>}
          </View>
        ))}
        {!list.length && <T color={C.soft}>Nothing here yet. Add what you take and tick it off each day.</T>}
      </View>
      <View style={{ gap: 10 }}><T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Add one</T>
        <Chips wrap items={PRESETS.map((p) => ({ id: p.name, label: p.name }))} value={null} onChange={(id) => start(PRESETS.find((p) => p.name === id)!)} />
      </View>
      <Row onPress={() => router.push({ pathname: '/food/[id]', params: { id: 'U460', meal: mealNow() } })}><View style={{ flex: 1 }}><T v="mid">Log a whey scoop</T><T v="small" color={C.soft}>Whey has calories and protein, so it counts as food</T></View><Icon name="next" color={C.soft} /></Row>
      <T v="small" color={C.soft}>Supplements never earn XP, and most people can meet their needs from food. Ask a doctor first if you have kidney problems, are pregnant or breastfeeding, or take any medicine.</T>
    </Sheet>
  );
}
