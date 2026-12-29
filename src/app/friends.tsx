import { useCallback, useEffect, useState } from 'react';
import { Share, View } from 'react-native';
import { Button, Field, Row, Sheet, T } from '@/components/ui';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

type P = { id: string; name: string };
type Board = { requests: P[]; friends: P[]; board: (P & { quests: number; me: boolean })[] | null };
export default function Friends() {
  const { home, act, say, pal } = useStore();
  const [b, setB] = useState<Board | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => supabase.rpc('friend_board').then(({ data }) => data && setB(data as Board)), []);
  useEffect(() => { load(); }, [load]);
  if (!home) return null;
  const { profile: p } = home;
  const add = async () => {
    setBusy(true);
    const r = await act(() => supabase.rpc('add_friend', { friend_code: code }), { quiet: true });
    setBusy(false);
    if (r.ok) { setCode(''); say(r.data === 'accepted' ? 'You are friends now' : 'Request sent'); load(); }
  };
  const answer = async (id: string, accept: boolean) => { await act(() => supabase.rpc('answer_friend', { other: id, accept }), { quiet: true }); load(); };
  return (
    <Sheet title="Friends">
      <View style={{ backgroundColor: C.raised, borderRadius: 6, padding: 16, gap: 8 }}>
        <T color={C.soft}>Your friend code</T><T v="title" selectable>{p.code}</T>
        <Button kind="line" title="Share code" style={{ minHeight: 48 }} onPress={() => Share.share({ message: `Add me on Kiln City. My code is ${p.code}` }).catch(() => say(`Your code is ${p.code}`))} />
      </View>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end' }}><Field label="Add by code" value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={8} style={{ flex: 1 }} /><Button title="Add" busy={busy} disabled={code.trim().length !== 8} onPress={add} /></View>
      {b && b.requests.length > 0 && <View><T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Requests</T>{b.requests.map((r) => <Row key={r.id}><T v="mid" style={{ flex: 1 }}>{r.name}</T><Button kind="quiet" title="Decline" onPress={() => answer(r.id, false)} /><Button kind="line" title="Accept" style={{ minHeight: 48 }} onPress={() => answer(r.id, true)} /></Row>)}</View>}
      <View style={{ gap: 10 }}>
        <T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Quests this week</T>
        {!p.board_on ? <><T color={C.soft}>The board is off. If you join, friends who also joined see your name and how many quests you finished. Never your calories, food or weight.</T><Button kind="line" title="Join the board" onPress={async () => { await act(() => supabase.from('profiles').update({ board_on: true }).eq('id', p.id), { quiet: true }); load(); }} /></>
          : <>{(b?.board ?? []).map((x, i) => <Row key={x.id}><T v="bold" style={{ width: 28 }}>{i + 1}</T><T v="mid" color={x.me ? pal.accent : C.ink} style={{ flex: 1 }}>{x.name}</T><T v="bold">{x.quests}</T></Row>)}<Button kind="quiet" title="Leave the board" onPress={async () => { await act(() => supabase.from('profiles').update({ board_on: false }).eq('id', p.id), { quiet: true }); load(); }} /></>}
      </View>
      {b && b.friends.length > 0 && <View><T v="title" style={{ fontSize: 22, lineHeight: 32 }}>Your friends</T>{b.friends.map((f) => <Row key={f.id}><T v="mid" style={{ flex: 1 }}>{f.name}</T><Button kind="quiet" title="Remove" onPress={() => answer(f.id, false)} /></Row>)}</View>}
    </Sheet>
  );
}
