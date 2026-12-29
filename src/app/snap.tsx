import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, TextInput, View } from 'react-native';
import { Button, Chips, Field, Icon, Sheet, T } from '@/components/ui';
import { describe } from '@/lib/describe';
import { findFood } from '@/lib/foods';
import { fmt, scale, total, type Nutrients } from '@/lib/nutrients';
import { mealNow, MEALS, useStore, type Meal } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, F } from '@/lib/theme';

type Item = { food_id: string | null; name: string; grams: number; grams_low: number; grams_high: number; reason: string; per_100g: Nutrients | null; on: boolean; text: string };

export default function Snap() {
  const { meal: m, say: typed } = useLocalSearchParams<{ meal?: Meal; say?: string }>();
  const { mine, rows, act, say, game, home, day, pal } = useStore();
  const [meal, setMeal] = useState<Meal>(m ?? mealNow());
  const [photo, setPhoto] = useState<{ uri: string; base64: string } | null>(null);
  const [note, setNote] = useState(typed ?? '');
  const [items, setItems] = useState<Item[] | null>(() => (typed ? describe(rows, typed)?.map((i) => ({ ...i, on: true, text: String(i.grams) })) ?? null : null));
  const [question, setQuestion] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = useRef(0);

  const take = async (camera: boolean) => {
    setError('');
    if (camera) {
      const p = await ImagePicker.requestCameraPermissionsAsync();
      if (!p.granted) return setError('Camera access is off. Turn it on in your phone’s settings, or choose a photo instead.');
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    const r = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (r.canceled) return;
    try {
      const a = r.assets[0];
      const ctx = ImageManipulator.manipulate(a.uri);
      if (Math.max(a.width, a.height) > 1000) ctx.resize(a.width > a.height ? { width: 1000 } : { height: 1000 });
      const out = await (await ctx.renderAsync()).saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
      setPhoto({ uri: out.uri, base64: out.base64!.replace(/^data:[^,]+,/, '') });
      setItems(null);
    } catch {
      setError('That photo could not be opened. Try another one.');
    }
  };
  const estimate = async () => {
    const mark = ++run.current;
    const quick = photo ? null : describe(rows, note);
    if (quick) {
      setError('');
      setQuestion(null);
      return setItems(quick.map((i) => ({ ...i, on: true, text: String(i.grams) })));
    }
    setBusy(true);
    setError('');
    const { data, error: e } = await supabase.functions.invoke('scan', { body: { image: photo?.base64 ?? '', note } });
    if (mark !== run.current) return;
    setBusy(false);
    if (e) {
      const body = await (e as { context?: Response }).context?.json?.().catch(() => null);
      return setError(body?.error ?? 'Photo estimates can’t be reached right now. Search for the food instead.');
    }
    const list = (data.items as Omit<Item, 'on' | 'text'>[]).map((i) => ({ ...i, on: true, text: String(i.grams) }));
    if (!list.length) return setError('No food found in that. Try a clearer photo or describe it.');
    setItems(list);
    setQuestion(data.question);
  };
  const perItem = (i: Item): Nutrients => findFood(i.food_id, mine)?.n ?? i.per_100g ?? {};
  const grams = (i: Item) => Math.min(Number(i.text.replace(',', '.')) || 0, 5000);
  const chosen = (items ?? []).filter((i) => i.on && grams(i) > 0);
  const sum = total(chosen.map((i) => scale(perItem(i), grams(i)))).sum;
  const edit = (at: number, p: Partial<Item>) => setItems((l) => l!.map((x, j) => (j === at ? { ...x, ...p } : x)));

  const save = async () => {
    setBusy(true);
    const { ok } = await act(async () => {
      const rows = [];
      for (const i of chosen) {
        let id = i.food_id;
        if (!id) {
          const { data, error: e } = await supabase.from('foods').insert({ owner: home!.profile.id, name: i.name.slice(0, 80), cat: 'Mine', unit: 'serving', unit_g: grams(i), diet: home!.profile.diet, src: 'Photo estimate', n: i.per_100g }).select('id').single();
          if (e) return { error: e };
          id = data.id as string;
        }
        rows.push({ food_id: id, grams: grams(i), meal, day: day ?? home!.today });
      }
      return supabase.from('logs').insert(rows);
    });
    setBusy(false);
    if (ok) { if (!game) say('Meal logged'); router.dismissAll(); }
  };

  return (
    <Sheet title={items ? 'Check the amounts' : 'Snap a meal'} footer={items
      ? <Button title={game ? `Log ${fmt(sum.kcal ?? 0)} kcal` : 'Log this meal'} busy={busy} disabled={!chosen.length} onPress={save} />
      : <Button title={busy ? '' : 'Estimate'} busy={busy} disabled={!photo && note.trim().length < 3} onPress={estimate} />}>
      {photo && <Image source={{ uri: photo.uri }} accessibilityLabel="Your meal photo" style={{ width: '100%', aspectRatio: items ? 2.2 : 1.3, borderRadius: 6, backgroundColor: C.raised }} resizeMode="cover" />}
      {!items && <>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button kind={photo ? 'line' : 'accent'} icon="camera" title={photo ? 'Retake' : 'Take photo'} style={{ flex: 1.3 }} onPress={() => take(true)} />
          <Button kind="line" title="Choose" style={{ flex: 1 }} onPress={() => take(false)} />
        </View>
        <Field label={photo ? 'Anything the photo can’t show?' : 'Or describe it'} value={note} onChangeText={setNote} multiline maxLength={500} placeholder={photo ? 'Two spoons of ghee on the dal' : '2 rotis, a katori of dal, some bhindi'} />
        <View style={{ gap: 4 }}><T v="mid">For the closest estimate</T><T color={C.soft}>Shoot from about 45 degrees, keep a spoon or your hand in frame for size, and mention oil, ghee or sugar.</T><T v="small" color={C.soft}>Photos go to Google Gemini’s free service, where they may be used to improve it and be seen by reviewers. Keep faces and documents out of frame.</T></View>
        {busy && <T color={C.soft}>Working it out. This usually takes a few seconds.</T>}
      </>}
      {items && <>
        <Chips fit items={MEALS} value={meal} onChange={setMeal} />
        {items.map((i, at) => {
          const known = findFood(i.food_id, mine);
          const g = grams(i);
          return (
            <View key={at} style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 14, gap: 8, opacity: i.on ? 1 : 0.45 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: i.on }} accessibilityLabel={`Include ${i.name}`} onPress={() => edit(at, { on: !i.on })} hitSlop={10} style={{ width: 28, height: 28, borderWidth: 2, borderColor: C.ink, borderRadius: 3, backgroundColor: i.on ? C.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{i.on && <Icon name="check" size={18} color={C.bg} />}</Pressable>
                <View style={{ flex: 1 }}><T v="mid">{known?.name ?? i.name}</T><T v="small" color={C.soft}>{i.reason}</T></View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: C.edge, borderRadius: 4, paddingHorizontal: 10, minHeight: 48 }}>
                  <TextInput accessibilityLabel={`${i.name} grams`} value={i.text} onChangeText={(text) => edit(at, { text: text.replace(/[^\d.,]/g, '').slice(0, 5) })} keyboardType="decimal-pad" selectTextOnFocus style={[{ color: C.ink, fontFamily: F.bold, fontSize: 18, width: 52, textAlign: 'right' }, { outlineStyle: 'none' } as object]} /><T color={C.soft}>g</T>
                </View>
              </View>
              <T v="small" color={C.soft}>{i.grams_low < i.grams_high ? `Likely ${fmt(i.grams_low)} to ${fmt(i.grams_high)} g. ` : ''}{game ? `${fmt(((perItem(i).kcal ?? 0) * g) / 100)} kcal at ${fmt(g)} g` : ''}{known ? '' : '. Not in the database, so its nutrients are estimated too'}</T>
            </View>
          );
        })}
        {question && <View style={{ backgroundColor: C.raised, borderRadius: 6, padding: 14, gap: 10 }}>
          <T v="bold">{question}</T>
          <Field label="Your answer" value={note} onChangeText={setNote} maxLength={500} />
          <Button kind="line" title="Estimate again" busy={busy} onPress={estimate} />
        </View>}
        <T v="small" color={C.soft}>{photo ? 'A photo can’t show oil or depth, so treat this as a starting point. ' : ''}Correct any weight you know.</T>
      </>}
      {error ? <T accessibilityRole="alert" color={pal.accent}>{error}</T> : null}
    </Sheet>
  );
}
