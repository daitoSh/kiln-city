import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Field, Sheet, T } from '@/components/ui';
import type { Key, Nutrients } from '@/lib/nutrients';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

const FIELDS: { k: Key; label: string; unit: string; must?: boolean }[] = [
  { k: 'kcal', label: 'Calories', unit: 'kcal', must: true }, { k: 'protein', label: 'Protein', unit: 'g', must: true }, { k: 'carbs', label: 'Carbs', unit: 'g', must: true }, { k: 'fat', label: 'Fat', unit: 'g', must: true },
  { k: 'fibre', label: 'Fibre', unit: 'g' }, { k: 'sugar', label: 'Added sugar', unit: 'g' }, { k: 'satfat', label: 'Saturated', unit: 'g' }, { k: 'sodium', label: 'Sodium', unit: 'mg' }, { k: 'calcium', label: 'Calcium', unit: 'mg' }, { k: 'iron', label: 'Iron', unit: 'mg' },
];
export default function Custom() {
  const p = useLocalSearchParams<{ meal?: string; name?: string }>();
  const { act, home, pal } = useStore();
  const [name, setName] = useState(p.name ?? '');
  const [serving, setServing] = useState('');
  const [v, setV] = useState<Partial<Record<Key, string>>>({});
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const n: Nutrients = {};
    for (const f of FIELDS) {
      const s = v[f.k]?.replace(',', '.').trim();
      if (!s) { if (f.must) return setNote(`Enter ${f.label.toLowerCase()} per 100 g.`); continue; }
      if (!Number.isFinite(Number(s)) || Number(s) < 0) return setNote(`Check ${f.label.toLowerCase()}.`);
      n[f.k] = Number(s);
    }
    const g = Number(serving.replace(',', '.'));
    if (!name.trim()) return setNote('Give it a name.');
    if (!(g > 0 && g <= 3000)) return setNote('Enter the weight of one serving in grams.');
    setBusy(true);
    setNote('');
    const r = await act(() => supabase.from('foods').insert({ owner: home!.profile.id, name: name.trim(), cat: 'Mine', unit: 'serving', unit_g: g, diet: home!.profile.diet, src: 'My food', n }).select('id').single());
    setBusy(false);
    if (r.ok) router.replace({ pathname: '/food/[id]', params: { id: (r.data as unknown as { id: string }).id, meal: p.meal } });
  };
  return (
    <Sheet title="Enter a food" footer={<>{note ? <T accessibilityRole="alert" color={pal.accent}>{note}</T> : null}<Button title="Save food" busy={busy} onPress={save} /></>}>
      <Field label="Name" value={name} onChangeText={setName} maxLength={80} />
      <Field label="One serving weighs" suffix="g" value={serving} onChangeText={setServing} keyboardType="decimal-pad" />
      <View style={{ gap: 4 }}><T v="bold">Values per 100 g</T><T color={C.soft}>Copy them from the label. Anything you leave blank shows as not measured.</T></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{FIELDS.map((f) => <Field key={f.k} label={f.must ? f.label : `${f.label}, optional`} suffix={f.unit} style={{ width: '47%', flexGrow: 1 }} value={v[f.k] ?? ''} onChangeText={(t) => setV({ ...v, [f.k]: t })} keyboardType="decimal-pad" />)}</View>
    </Sheet>
  );
}
