import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Skyline } from '@/components/skyline';
import { Button, Field, T } from '@/components/ui';
import { readable } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, PALETTES } from '@/lib/theme';

export default function SignIn() {
  const ins = useSafeAreaInsets();
  const [create, setCreate] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const go = async () => {
    setNote('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setNote('Enter a valid email address.');
    if (password.length < 8) return setNote('Use a password of at least 8 characters.');
    setBusy(true);
    const creds = { email: email.trim(), password };
    const { data, error } = create ? await supabase.auth.signUp(creds) : await supabase.auth.signInWithPassword(creds);
    setBusy(false);
    if (error) setNote(/invalid login/i.test(error.message) ? 'That email and password don’t match.' : readable(error.message));
    else if (create && !data.session) setNote('Check your email to confirm the account, then sign in.');
  };
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <View style={{ backgroundColor: PALETTES.alert.sky, paddingTop: ins.top + 32, height: 350 + ins.top }}>
          <View style={{ paddingHorizontal: 20 }}>
            <T v="big" style={{ fontSize: 68, lineHeight: 84 }}>Kiln City</T>
            <T v="mid">Log your food. Hit your goals. Bring the lights back.</T>
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><Skyline restored={3} spark={0.6} pal={PALETTES.alert} height={180} /></View>
        </View>
        <View style={{ padding: 20, gap: 16, paddingBottom: ins.bottom + 24 }}>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" />
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={create ? 'new-password' : 'current-password'} textContentType={create ? 'newPassword' : 'password'} onSubmitEditing={go} />
          {note ? <T accessibilityRole="alert" color={PALETTES.alert.accent}>{note}</T> : null}
          <Button title={create ? 'Create account' : 'Sign in'} busy={busy} onPress={go} />
          <Button kind="quiet" title={create ? 'I already have an account' : 'Create a new account'} onPress={() => { setCreate(!create); setNote(''); }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
