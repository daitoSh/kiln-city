import { router } from 'expo-router';
import { useState } from 'react';
import { Button, Field, Sheet, T } from '@/components/ui';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

export default function Weight() {
  const { act, home, say } = useStore();
  const [kg, setKg] = useState(String(home?.profile.weight_kg ?? ''));
  const [busy, setBusy] = useState(false);
  const v = Number(kg.replace(',', '.'));
  const save = async () => {
    setBusy(true);
    const { ok } = await act(() => supabase.from('weights').upsert({ user_id: home!.profile.id, day: home!.today, kg: v }), { quiet: true });
    setBusy(false);
    if (ok) { say('Weight saved'); router.back(); }
  };
  return (
    <Sheet title="Add weight" footer={<Button title="Save" busy={busy} disabled={!(v >= 30 && v <= 300)} onPress={save} />}>
      <Field label="Today" suffix="kg" value={kg} onChangeText={setKg} keyboardType="decimal-pad" selectTextOnFocus autoFocus />
      <T color={C.soft}>Weight moves by a kilo or two from water alone. The trend over weeks is what counts, and it earns no XP either way.</T>
    </Sheet>
  );
}
