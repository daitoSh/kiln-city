import { router } from 'expo-router';
import { useState } from 'react';
import { check, ProfileForm, toDraft } from '@/components/profile-form';
import { Button, Sheet, T } from '@/components/ui';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';

export default function EditProfile() {
  const { home, act, pal, say } = useStore();
  const [d, setD] = useState(toDraft(home?.profile));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const r = check(d);
    if ('error' in r) return setNote(r.error);
    setBusy(true);
    const { ok } = await act(() => supabase.from('profiles').update(r.row).eq('id', home!.profile.id), { quiet: true });
    setBusy(false);
    if (ok) { say('Targets updated'); router.back(); }
  };
  return (
    <Sheet title="Goal and details" footer={<>{note ? <T accessibilityRole="alert" color={pal.accent}>{note}</T> : null}<Button title="Save" busy={busy} onPress={save} /></>}>
      <ProfileForm value={d} onChange={setD} editing />
    </Sheet>
  );
}
