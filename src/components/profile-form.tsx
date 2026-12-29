import { useState } from 'react';
import { View } from 'react-native';
import { shift, type Profile } from '@/lib/store';
import { Chips, Field, T } from './ui';

export type Draft = { name: string; sex: 'm' | 'f' | null; birth: string; height: string; weight: string; activity: number | null; goal: Profile['goal'] | null; target: string; weeks: string; diet: 0 | 1 | 2 | null };
export const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const toDraft = (p?: Profile): Draft => ({
  name: p?.name ?? '', sex: p?.sex ?? null, birth: p ? p.birth.split('-').reverse().join('/') : '', height: p ? String(p.height_cm) : '', weight: p ? String(p.weight_kg) : '',
  activity: p?.activity ?? null, goal: p?.goal ?? null, target: p?.target_kg ? String(p.target_kg) : '',
  weeks: p?.target_date ? String(Math.max(1, Math.round((Date.parse(p.target_date) - Date.parse(today())) / 604800000))) : '12', diet: p?.diet ?? null,
});
const num = (s: string) => Number(s.replace(',', '.'));
export function check(d: Draft): { error: string } | { row: Record<string, unknown> } {
  const m = d.birth.match(/^(\d{1,2})\D(\d{1,2})\D(\d{4})$/);
  const birth = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
  if (!d.name.trim()) return { error: 'What should we call you?' };
  if (!m || Number.isNaN(Date.parse(birth)) || new Date(birth).toISOString().slice(0, 10) !== birth) return { error: 'Enter your date of birth as DD/MM/YYYY.' };
  if (!d.sex) return { error: 'Pick male or female. Iron and energy needs depend on it.' };
  if (!(num(d.height) >= 120 && num(d.height) <= 230)) return { error: 'Enter your height in cm.' };
  if (!(num(d.weight) >= 30 && num(d.weight) <= 300)) return { error: 'Enter your weight in kg.' };
  if (!d.activity) return { error: 'Pick how active your days are.' };
  if (d.diet === null) return { error: 'Pick what you eat.' };
  if (!d.goal) return { error: 'Pick a goal.' };
  const t = num(d.target);
  const w = Math.round(num(d.weeks));
  if (d.goal !== 'maintain') {
    if (!(t >= 30 && t <= 300)) return { error: 'Enter your goal weight in kg.' };
    if (d.goal === 'lose' && t >= num(d.weight)) return { error: 'Your goal weight must be below your current weight.' };
    if (d.goal === 'gain' && t <= num(d.weight)) return { error: 'Your goal weight must be above your current weight.' };
    if (!(w >= 1 && w <= 260)) return { error: 'Enter how many weeks you want to take.' };
  }
  const keep = d.goal === 'maintain';
  return { row: { name: d.name.trim().slice(0, 30), sex: d.sex, birth, height_cm: num(d.height), activity: d.activity, goal: d.goal, target_kg: keep ? null : t, target_date: keep ? null : shift(today(), w * 7), diet: d.diet, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata' } };
}

export function ProfileForm({ value: d, onChange, editing }: { value: Draft; onChange: (d: Draft) => void; editing?: boolean }) {
  const set = (p: Partial<Draft>) => onChange({ ...d, ...p });
  const [birthRaw, setBirthRaw] = useState(d.birth);
  const birth = (s: string) => {
    let v = s.replace(/[^\d/]/g, '');
    if (s.length > birthRaw.length && (/^\d{2}$/.test(v) || /^\d{2}\/\d{2}$/.test(v))) v += '/';
    v = v.slice(0, 10);
    setBirthRaw(v);
    set({ birth: v });
  };
  return (
    <View style={{ gap: 22 }}>
      <Field label="Name" value={d.name} onChangeText={(name) => set({ name })} maxLength={30} autoComplete="given-name" />
      <Field label="Date of birth" value={birthRaw} onChangeText={birth} placeholder="DD/MM/YYYY" keyboardType="number-pad" />
      <View style={{ gap: 8 }}><T v="mid">Body</T><Chips items={[{ id: 'm', label: 'Male' }, { id: 'f', label: 'Female' }]} value={d.sex} onChange={(v) => set({ sex: v as 'm' | 'f' })} wrap /></View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="Height" suffix="cm" style={{ flex: 1 }} value={d.height} onChangeText={(height) => set({ height })} keyboardType="decimal-pad" />
        {!editing && <Field label="Weight" suffix="kg" style={{ flex: 1 }} value={d.weight} onChangeText={(weight) => set({ weight })} keyboardType="decimal-pad" />}
      </View>
      <View style={{ gap: 8 }}><T v="mid">Your usual day</T><Chips wrap items={[{ id: 1, label: 'Mostly sitting' }, { id: 2, label: 'Sitting, some walking or gym' }, { id: 3, label: 'On my feet or training daily' }, { id: 4, label: 'Heavy physical work' }]} value={d.activity} onChange={(activity) => set({ activity: Number(activity) })} /></View>
      <View style={{ gap: 8 }}><T v="mid">I eat</T><Chips wrap items={[{ id: 0, label: 'Vegetarian' }, { id: 1, label: 'Vegetarian and eggs' }, { id: 2, label: 'Everything' }]} value={d.diet} onChange={(v) => set({ diet: Number(v) as 0 | 1 | 2 })} /></View>
      <View style={{ gap: 8 }}><T v="mid">Goal</T><Chips wrap items={[{ id: 'lose', label: 'Lose fat' }, { id: 'maintain', label: 'Stay here' }, { id: 'gain', label: 'Gain muscle' }]} value={d.goal} onChange={(v) => set({ goal: v as Profile['goal'] })} /></View>
      {d.goal && d.goal !== 'maintain' && (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Field label="Goal weight" suffix="kg" style={{ flex: 1 }} value={d.target} onChangeText={(target) => set({ target })} keyboardType="decimal-pad" />
          <Field label="In how long" suffix="weeks" style={{ flex: 1 }} value={d.weeks} onChangeText={(weeks) => set({ weeks })} keyboardType="number-pad" />
        </View>
      )}
    </View>
  );
}
