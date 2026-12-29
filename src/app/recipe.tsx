import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Button, Field, Icon, Row, Sheet, T } from '@/components/ui';
import { fmt, scale, total, type Food } from '@/lib/nutrients';
import { search } from '@/lib/search';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

export default function Recipe() {
  const { rows, act, game, pal, say } = useStore();
  const [title, setTitle] = useState('');
  const [items, setItems] = useState<{ food: Food; grams: string }[]>([]);
  const [q, setQ] = useState('');
  const [cooked, setCooked] = useState('');
  const [servings, setServings] = useState('2');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const found = useMemo(() => (q.trim() ? search(rows, q, 6) : []), [q, rows]);
  const num = (s: string) => Number(s.replace(',', '.')) || 0;
  const sum = total(items.map((i) => scale(i.food.n, num(i.grams)))).sum;
  const each = num(servings) || 1;
  const save = async () => {
    if (!title.trim()) return setNote('Name your recipe.');
    if (!items.length || items.some((i) => num(i.grams) <= 0)) return setNote('Add ingredients and their weights.');
    if (num(servings) <= 0) return setNote('Enter how many servings it makes.');
    setBusy(true);
    setNote('');
    const r = await act(() => supabase.rpc('save_recipe', { title: title.trim(), items: items.map((i) => ({ food_id: i.food.id, grams: num(i.grams) })), cooked_g: num(cooked) || null, servings: num(servings) }));
    setBusy(false);
    if (r.ok) { say('Recipe saved'); router.replace({ pathname: '/food/[id]', params: { id: r.data as string } }); }
  };
  return (
    <Sheet title="Build a recipe" footer={<>{note ? <T accessibilityRole="alert" color={pal.accent}>{note}</T> : null}<Button title="Save recipe" busy={busy} onPress={save} /></>}>
      <Field label="Name" value={title} onChangeText={setTitle} maxLength={80} placeholder="Maa ki dal" />
      <View>
        <Field label="Add an ingredient" value={q} onChangeText={setQ} placeholder="Search" autoCorrect={false} />
        {found.map((f) => <Row key={f.id} label={`Add ${f.name}`} onPress={() => { setItems([...items, { food: f, grams: String(f.g) }]); setQ(''); }}><T v="mid" style={{ flex: 1 }}>{f.name}</T><Icon name="plus" color={C.soft} /></Row>)}
      </View>
      {items.map((i, at) => (
        <View key={at} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T v="mid" style={{ flex: 1 }}>{i.food.name}</T>
          <TextInput accessibilityLabel={`${i.food.name} grams`} value={i.grams} selectTextOnFocus keyboardType="decimal-pad" onChangeText={(g) => setItems(items.map((x, j) => (j === at ? { ...x, grams: g.replace(/[^\d.,]/g, '').slice(0, 6) } : x)))} style={{ color: C.ink, fontFamily: F.bold, fontSize: 18, width: 78, minHeight: 48, textAlign: 'right', borderWidth: 1.5, borderColor: C.edge, borderRadius: 4, paddingHorizontal: 10 }} />
          <T color={C.soft}>g</T>
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${i.food.name}`} onPress={() => setItems(items.filter((_, j) => j !== at))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={C.soft} /></Pressable>
        </View>
      ))}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Field label="Cooked weight" suffix="g" style={{ flex: 1 }} value={cooked} onChangeText={setCooked} keyboardType="decimal-pad" />
        <Field label="Servings" style={{ flex: 1 }} value={servings} onChangeText={setServings} keyboardType="decimal-pad" />
      </View>
      <T v="small" color={C.soft}>Weigh the finished dish if you can. Water added or lost changes calories per gram.</T>
      {items.length > 0 && <T v="bold">Each serving: {game ? `${fmt((sum.kcal ?? 0) / each)} kcal, ` : ''}{fmt((sum.protein ?? 0) / each)} g protein</T>}
    </Sheet>
  );
}
