import { useState } from 'react';
import { Platform, Switch, View } from 'react-native';
import { Button, Field, Row, Sheet, T } from '@/components/ui';
import { useStore, type Profile } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

export default function Settings() {
  const { home, act, pal, session, say } = useStore();
  const [sure, setSure] = useState(false);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);
  if (!home) return null;
  const p = home.profile;
  const set = (v: Partial<Profile>) => act(() => supabase.from('profiles').update(v).eq('id', p.id), { quiet: true });
  const toggle = (title: string, text: string, value: boolean, key: 'game_on' | 'sound_on') => (
    <Row><View style={{ flex: 1 }}><T v="mid">{title}</T><T v="small" color={C.soft}>{text}</T></View><Switch accessibilityLabel={title} value={value} onValueChange={(v) => { set({ [key]: v }); }} trackColor={{ true: pal.bar, false: C.line }} thumbColor={C.ink} ios_backgroundColor={C.line} {...(Platform.OS === 'web' ? ({ activeThumbColor: C.ink } as object) : null)} /></Row>
  );
  return (
    <Sheet title="Settings">
      <View>
        {toggle('Game and calorie numbers', 'Turn this off for a quiet food diary: no XP, quests or awards, and calories are hidden. Your progress is kept.', p.game_on, 'game_on')}
        {toggle('Sounds', 'Reward sounds. They stay silent when your phone is on silent.', p.sound_on, 'sound_on')}
      </View>
      <View style={{ gap: 6 }}>
        <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Where the numbers come from</T>
        <T color={C.soft}>Indian dishes: Indian Nutrient Databank (Vijayakumar et al., 2024), with fried foods corrected for oil left in the pan. Plain foods: USDA FoodData Central. Packaged foods: Open Food Facts. Daily needs: ICMR-NIN 2020. Sugar, salt and saturated fat limits: WHO.</T>
        <T color={C.soft}>Meal photos and notes are sent to Google Gemini’s free service. Google may use them to improve its products, and people there may review them. This app does not store your photos.</T>
      </View>
      <View style={{ gap: 10 }}>
        <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Account</T><T color={C.soft}>{session?.user.email}</T>
        <Button kind="line" title="Sign out" onPress={() => supabase.auth.signOut()} />
        {!sure ? <Button kind="quiet" title="Delete account" onPress={() => setSure(true)} /> : <View style={{ backgroundColor: C.raised, borderRadius: 6, padding: 16, gap: 12 }}>
          <T v="bold">Delete everything?</T><T color={C.soft}>Your logs, weight, awards and city are erased for good. Type DELETE to confirm.</T>
          <Field label="Confirm" value={word} onChangeText={setWord} autoCapitalize="characters" autoCorrect={false} />
          <Button kind="accent" title="Delete my account" busy={busy} disabled={word.trim().toUpperCase() !== 'DELETE'} onPress={async () => { setBusy(true); const { error } = await supabase.rpc('delete_account'); setBusy(false); if (error) say('Could not delete the account. Try again.', 'error'); else await supabase.auth.signOut({ scope: 'local' }); }} />
          <Button kind="quiet" title="Keep my account" onPress={() => { setSure(false); setWord(''); }} />
        </View>}
      </View>
    </Sheet>
  );
}
