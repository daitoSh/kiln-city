import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Keyboard, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chips, Icon, Row, Sheet, T } from '@/components/ui';
import { describe } from '@/lib/describe';
import { CATEGORIES, findFood, FOODS } from '@/lib/foods';
import { fmt, type Food } from '@/lib/nutrients';
import { search } from '@/lib/search';
import { mealNow, MEALS, useStore, type Meal } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function Add() {
  const { meal: m, pick } = useLocalSearchParams<{ meal?: Meal; pick?: string }>();
  const { rows, recent, mine, game, pal } = useStore();
  const ins = useSafeAreaInsets();
  const [meal, setMeal] = useState<Meal>(m ?? mealNow());
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('Recent');
  const cats = ['Recent', ...(mine.length ? ['Mine'] : []), ...CATEGORIES];
  const list = useMemo<Food[]>(() => {
    if (q.trim()) return search(rows, q);
    if (cat === 'Mine') return mine;
    if (cat === 'Recent') {
      const r = recent.map((x) => findFood(x.food_id, mine)).filter((f): f is Food => !!f).slice(0, 40);
      return r.length ? r : ['Chapati/Roti', 'Boiled rice', 'Washed moong dal', 'Curd', 'Idli', 'Poha', 'Milk tea with sugar', 'Banana', 'Boiled egg', 'Potato samosa'].map((n) => FOODS.find((f) => f.name === n)!).filter(Boolean);
    }
    return FOODS.filter((f) => f.cat === cat);
  }, [q, cat, rows, recent, mine]);
  const combo = useMemo(() => (q.trim() ? describe(rows, q) : null), [q, rows]);
  return (
    <Sheet title="Add food" scroll={false}>
      <View style={{ paddingHorizontal: 20, gap: 12, paddingBottom: 10 }}>
        <Chips fit items={MEALS} value={meal} onChange={setMeal} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 2, borderColor: C.ink, borderRadius: 4, paddingHorizontal: 14, minHeight: 54 }}>
          <Icon name="search" />
          <TextInput autoFocus={!pick} accessibilityLabel="Search food" value={q} onChangeText={setQ} placeholder="Roti, vada pav, dahi..." placeholderTextColor={C.edge} selectionColor={pal.accent} autoCorrect={false} returnKeyType="search" clearButtonMode="while-editing"
            style={[{ flex: 1, minWidth: 0, color: C.ink, fontFamily: F.mid, fontSize: 17, paddingVertical: 12 }, { outlineStyle: 'none' } as object]} />
        </View>
        {combo && (combo.length > 1 || /\d/.test(q)) && <Row label="Add as a meal" onPress={() => router.push({ pathname: '/snap', params: { meal, say: q.trim() } })} style={{ borderTopWidth: 0, backgroundColor: C.raised, borderRadius: 4, paddingHorizontal: 14 }}>
          <View style={{ flex: 1 }}><T v="mid">{combo.map((i) => `${i.name}, ${i.grams} g`).join(' + ')}</T><T v="small" color={C.soft}>Add all of this</T></View>{game && <T v="mid">{fmt(combo.reduce((a, i) => a + (i.kcal * i.grams) / 100, 0))}</T>}<Icon name="plus" color={C.soft} />
        </Row>}
        {!q && <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button kind="line" icon="camera" title="Photo" style={{ flex: 1, minHeight: 50, paddingHorizontal: 8 }} onPress={() => router.push({ pathname: '/snap', params: { meal } })} />
          <Button kind="line" icon="barcode" title="Barcode" style={{ flex: 1, minHeight: 50, paddingHorizontal: 8 }} onPress={() => router.push({ pathname: '/barcode', params: { meal } })} />
        </View>}
        {!q && <Chips items={cats.map((c) => ({ id: c, label: c }))} value={cat} onChange={setCat} />}
      </View>
      <FlatList data={list} keyExtractor={(f) => f.id} keyboardShouldPersistTaps="handled" onScrollBeginDrag={Keyboard.dismiss} initialNumToRender={14} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: ins.bottom + 24 }}
        renderItem={({ item: f }) => (
          <Row label={f.name} onPress={() => router.push({ pathname: '/food/[id]', params: { id: f.id, meal } })}>
            <View style={{ flex: 1 }}><T v="mid">{f.name}</T><T v="small" color={C.soft} numberOfLines={1}>{f.alt ? `${f.alt}. ` : ''}1 {f.unit}, {f.g} g</T></View>
            {game && <T v="mid">{fmt((f.n.kcal! * f.g) / 100)}</T>}<Icon name="next" size={18} color={C.soft} />
          </Row>
        )}
        ListEmptyComponent={combo ? undefined : <View style={{ paddingVertical: 20, gap: 6 }}><T v="bold">No match for “{q.trim()}”</T><T color={C.soft}>Try another spelling, describe it in Photo, or add it yourself.</T></View>}
        ListFooterComponent={<View style={{ paddingTop: 18, gap: 10 }}><Button kind="line" icon="write" title="Build a recipe" onPress={() => router.push('/recipe')} /><Button kind="quiet" title="Enter a food by hand" onPress={() => router.push({ pathname: '/custom', params: { meal, name: q.trim() } })} /></View>} />
    </Sheet>
  );
}
