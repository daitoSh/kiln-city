import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { Button, Field, Sheet, T } from '@/components/ui';
import type { Nutrients } from '@/lib/nutrients';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C } from '@/lib/theme';

const G: [keyof Nutrients, string, number][] = [['protein', 'proteins', 1], ['carbs', 'carbohydrates', 1], ['fat', 'fat', 1], ['fibre', 'fiber', 1], ['satfat', 'saturated-fat', 1], ['sodium', 'sodium', 1000], ['calcium', 'calcium', 1000], ['iron', 'iron', 1000], ['potassium', 'potassium', 1000], ['vitc', 'vitamin-c', 1000]];

export default function Barcode() {
  const { meal } = useLocalSearchParams<{ meal?: string }>();
  const { home, mine, pal, reload } = useStore();
  const [perm, ask] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const lock = useRef('');
  const look = async (raw: string) => {
    const c = raw.replace(/\D/g, '');
    if (c.length < 8 || c.length > 14) return setNote('A barcode has 8 to 14 digits.');
    if (lock.current === c) return;
    lock.current = c;
    setBusy(true);
    setNote('');
    try {
      const { data: had } = await supabase.from('foods').select('id').eq('barcode', c).not('owner', 'is', null).limit(1).maybeSingle();
      if (had && mine.some((f) => f.id === had.id)) return router.replace({ pathname: '/food/[id]', params: { id: had.id as string, meal } });
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${c}?fields=product_name,brands,nutriments,serving_quantity`);
      const p = (await r.json())?.product;
      const x = p?.nutriments ?? {};
      const kcal = Number(x['energy-kcal_100g'] ?? (x['energy-kj_100g'] ?? x.energy_100g) / 4.184);
      if (!p?.product_name || !Number.isFinite(kcal) || x.proteins_100g === undefined || x.carbohydrates_100g === undefined || x.fat_100g === undefined) {
        lock.current = '';
        return setNote('This product has no nutrition data yet. Take a photo of its label instead, or enter it by hand.');
      }
      const n: Nutrients = { kcal: Math.round(kcal) };
      for (const [k, key, by] of G) if (Number.isFinite(Number(x[`${key}_100g`])) && x[`${key}_100g`] !== '') n[k] = Math.max(0, Number(x[`${key}_100g`]) * by);
      if (Number.isFinite(Number(x['added-sugars_100g'] ?? x.sugars_100g))) n.sugar = Math.max(0, Number(x['added-sugars_100g'] ?? x.sugars_100g));
      const serving = Number(p.serving_quantity);
      const { data, error } = await supabase.from('foods').insert({ owner: home!.profile.id, name: `${p.product_name}${p.brands ? `, ${String(p.brands).split(',')[0]}` : ''}`.slice(0, 80), cat: 'Mine', unit: 'serving', unit_g: serving > 0 && serving <= 1000 ? serving : 30, diet: home!.profile.diet, src: 'Label', barcode: c, n }).select('id').single();
      if (error) {
        lock.current = '';
        return setNote('The data for this product looks wrong. Enter it by hand from the label.');
      }
      await reload();
      router.replace({ pathname: '/food/[id]', params: { id: data.id as string, meal } });
    } catch {
      lock.current = '';
      setNote('Could not look that up. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Sheet title="Scan a barcode">
      {Platform.OS !== 'web' && (perm?.granted
        ? <CameraView style={{ width: '100%', aspectRatio: 1.4, borderRadius: 6, overflow: 'hidden' }} barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }} onBarcodeScanned={busy ? undefined : ({ data }) => { setCode(data); look(data); }} />
        : <View style={{ gap: 12 }}><T color={C.soft}>Point your camera at the barcode on the pack.</T><Button kind="accent" icon="camera" title="Allow camera" onPress={ask} /></View>)}
      <Field label="Or type the number" value={code} onChangeText={setCode} keyboardType="number-pad" onSubmitEditing={() => look(code)} />
      {note ? <T accessibilityRole="alert" color={pal.accent}>{note}</T> : null}
      <Button title="Look it up" busy={busy} disabled={!code} onPress={() => { lock.current = ''; look(code); }} />
      <Button kind="quiet" title="Enter it by hand" onPress={() => router.replace({ pathname: '/custom', params: { meal } })} />
      <T v="small" color={C.soft}>Product data comes from Open Food Facts, which anyone can edit. Compare it with the pack.</T>
    </Sheet>
  );
}
