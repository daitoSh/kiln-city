import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Chips, Field, Sheet, T } from '@/components/ui';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

const KINDS = ['Walk', 'Run', 'Gym', 'Yoga', 'Cycling', 'Cricket', 'Football', 'Badminton', 'Swimming', 'Dance', 'Home workout', 'Other'].map((k) => ({ id: k, label: k }));
export default function Workout() {
  const p = useLocalSearchParams<{ id?: string; kind?: string; minutes?: string }>();
  const { act, home, day } = useStore();
  const [kind, setKind] = useState(p.kind ?? 'Walk');
  const [min, setMin] = useState(p.minutes ?? '30');
  const [busy, setBusy] = useState(false);
  const minutes = Math.round(Number(min));
  const run = async (fn: Parameters<typeof act>[0]) => { setBusy(true); const { ok } = await act(fn, { quiet: true }); setBusy(false); if (ok) router.back(); };
  return (
    <Sheet title={p.id ? 'Workout' : 'Log a workout'} footer={p.id
      ? <Button kind="line" icon="trash" title="Delete workout" busy={busy} onPress={() => run(() => supabase.from('workouts').delete().eq('id', p.id!))} />
      : <Button title="Log workout" busy={busy} disabled={!(minutes >= 5 && minutes <= 600)} onPress={() => run(() => supabase.from('workouts').insert({ kind, minutes, day: day ?? home!.today }))} />}>
      {p.id ? <T v="bold">{p.kind}, {p.minutes} minutes</T> : <>
        <Chips wrap items={KINDS} value={kind} onChange={setKind} />
        <Field label="How long" suffix="minutes" value={min} onChangeText={setMin} keyboardType="number-pad" />
        <T color={C.soft}>Movement is its own win. It never changes how much you should eat today.</T>
      </>}
    </Sheet>
  );
}
