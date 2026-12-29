import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { check, ProfileForm, toDraft } from '@/components/profile-form';
import { Button, T } from '@/components/ui';
import { readable, useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

export default function Setup() {
  const { session, reload, pal } = useStore();
  const ins = useSafeAreaInsets();
  const [d, setD] = useState(toDraft());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    const r = check(d);
    if ('error' in r) return setNote(r.error);
    setBusy(true);
    setNote('');
    const { error } = await supabase.from('profiles').insert({ ...r.row, id: session!.user.id, weight_kg: Number(d.weight.replace(',', '.')) });
    if (error) setNote(readable(error.message));
    else await reload();
    setBusy(false);
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: ins.top + 24, paddingBottom: ins.bottom + 32, gap: 22 }}>
        <View style={{ gap: 6 }}><T v="title" style={{ fontSize: 34, lineHeight: 46 }}>Set your targets</T><T color={C.soft}>Your calories, protein, vitamins and minerals are worked out from this. Only you can see it.</T></View>
        <ProfileForm value={d} onChange={setD} />
        {note ? <T accessibilityRole="alert" color={pal.accent}>{note}</T> : null}
        <Button title="Enter the city" busy={busy} onPress={save} />
        <Button kind="quiet" title="Sign out" onPress={() => supabase.auth.signOut()} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
