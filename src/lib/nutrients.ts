export type Key =
  | 'kcal' | 'protein' | 'carbs' | 'fat' | 'fibre' | 'sugar' | 'satfat' | 'calcium' | 'iron' | 'magnesium' | 'phosphorus'
  | 'potassium' | 'sodium' | 'zinc' | 'vita' | 'vitc' | 'vitd' | 'b1' | 'b2' | 'b3' | 'b6' | 'folate' | 'b12';
export type Nutrients = Partial<Record<Key, number>>;
export type Targets = {
  maintenance: number;
  measured: boolean;
  bmr: number;
  bmi: number;
  eta: string | null;
  notes: string[];
  need: Nutrients & { water?: number };
  limit: Nutrients;
};
export type Food = {
  id: string;
  name: string;
  alt: string;
  cat: string;
  unit: string;
  g: number;
  diet: 0 | 1 | 2;
  src: string;
  n: Nutrients;
};

export const INFO: Record<Key, { label: string; unit: string; why: string }> = {
  kcal: { label: 'Calories', unit: 'kcal', why: 'Energy for the day' },
  protein: { label: 'Protein', unit: 'g', why: 'Builds and repairs muscle' },
  carbs: { label: 'Carbs', unit: 'g', why: 'Main fuel' },
  fat: { label: 'Fat', unit: 'g', why: 'Hormones and vitamin absorption' },
  fibre: { label: 'Fibre', unit: 'g', why: 'Digestion and fullness' },
  sugar: { label: 'Added sugar', unit: 'g', why: 'Keep under the limit' },
  satfat: { label: 'Saturated fat', unit: 'g', why: 'Keep under the limit' },
  sodium: { label: 'Sodium', unit: 'mg', why: 'Keep under the limit' },
  calcium: { label: 'Calcium', unit: 'mg', why: 'Bones and teeth' },
  iron: { label: 'Iron', unit: 'mg', why: 'Carries oxygen. Vitamin C helps you absorb it' },
  magnesium: { label: 'Magnesium', unit: 'mg', why: 'Muscles, nerves and sleep' },
  phosphorus: { label: 'Phosphorus', unit: 'mg', why: 'Bones and energy' },
  potassium: { label: 'Potassium', unit: 'mg', why: 'Balances sodium' },
  zinc: { label: 'Zinc', unit: 'mg', why: 'Immunity and healing' },
  vita: { label: 'Vitamin A', unit: 'µg', why: 'Eyes and skin' },
  vitc: { label: 'Vitamin C', unit: 'mg', why: 'Immunity and iron absorption' },
  vitd: { label: 'Vitamin D', unit: 'µg', why: 'Bones. Most of it comes from sunlight' },
  b1: { label: 'Thiamine (B1)', unit: 'mg', why: 'Turns food into energy' },
  b2: { label: 'Riboflavin (B2)', unit: 'mg', why: 'Turns food into energy' },
  b3: { label: 'Niacin (B3)', unit: 'mg', why: 'Skin and nerves' },
  b6: { label: 'Vitamin B6', unit: 'mg', why: 'Uses the protein you eat' },
  folate: { label: 'Folate', unit: 'µg', why: 'Makes new blood cells' },
  b12: { label: 'Vitamin B12', unit: 'µg', why: 'Nerves and blood. Mostly in dairy, eggs and meat' },
};

export const GROUPS: { title: string; keys: Key[] }[] = [
  { title: 'Macros', keys: ['protein', 'carbs', 'fat', 'fibre'] },
  { title: 'Minerals', keys: ['iron', 'calcium', 'magnesium', 'zinc', 'potassium', 'phosphorus'] },
  { title: 'Vitamins', keys: ['vita', 'vitc', 'vitd', 'b1', 'b2', 'b3', 'b6', 'folate', 'b12'] },
];
export const LIMITS: Key[] = ['sugar', 'satfat', 'sodium'];
const WATCH: Key[] = ['protein', 'fibre', 'iron', 'calcium', 'magnesium', 'zinc', 'potassium', 'vita', 'vitc', 'folate', 'b1', 'b2', 'b3', 'b6'];

const MINOR = new Set<Key>(['b1', 'b2', 'b3', 'b6', 'potassium', 'zinc', 'vita']);
const EVERYDAY = /^(U(00[1-8]|010|1|2|3|43)|M(13|15|23|24))/;

export const scale = (n: Nutrients, grams: number): Nutrients =>
  Object.fromEntries(Object.entries(n).map(([k, v]) => [k, (v! * grams) / 100]));

export function total(list: Nutrients[]): { sum: Nutrients; partial: Set<Key> } {
  const sum: Nutrients = {};
  const partial = new Set<Key>();
  for (const n of list) {
    for (const k of Object.keys(INFO) as Key[]) {
      if (n[k] === undefined) partial.add(k);
      else sum[k] = (sum[k] ?? 0) + n[k]!;
    }
  }
  return { sum, partial };
}

export function lowIn(n: Nutrients, need: Nutrients, share = 0.8): Key[] {
  const energy = (n.kcal ?? 0) / (need.kcal || 1);
  if (energy <= 0) return [];
  return WATCH.filter((k) => n[k] !== undefined && need[k])
    .map((k) => ({ k, r: n[k]! / need[k]! }))
    .filter(({ r }) => r < Math.min(energy, 1) * share)
    .sort((a, b) => a.r + (MINOR.has(a.k) ? energy / 2 : 0) - b.r - (MINOR.has(b.k) ? energy / 2 : 0))
    .map(({ k }) => k);
}

export function richIn(n: Nutrients, need: Nutrients): Key[] {
  return WATCH.filter((k) => (n[k] ?? 0) / (need[k] || Infinity) >= 0.15).sort((a, b) => n[b]! / need[b]! - n[a]! / need[a]!);
}

const SUGGEST = new Set(['Breakfast', 'Rice', 'Breads', 'Dal & legumes', 'Sabzi', 'Meat & fish', 'Soups & salads', 'Dairy & eggs', 'Fruit', 'Vegetables', 'Nuts & seeds']);

export function fillers(foods: Food[], low: Key[], sum: Nutrients, need: Nutrients, diet: number, count = 6): { food: Food; key: Key }[] {
  if (!low.length) return [];
  const keys = low.slice(0, 5);
  const pool = foods.filter((f) => SUGGEST.has(f.cat) && f.diet <= diet && f.id !== 'U013' && f.id !== 'U014').map((food) => {
    const s = scale(food.n, food.g);
    const part = keys.map((k) => {
      const gap = need[k]! - (sum[k] ?? 0);
      return gap > 0 ? Math.min(1, (s[k] ?? 0) / gap) : 0;
    });
    return { food, part, all: part.reduce((x, y) => x + y, 0), cost: (s.kcal ?? 0) + 120 + Math.max(0, (s.sodium ?? 0) - 400) };
  });
  const out: { food: Food; key: Key }[] = [];
  const cats: Record<string, number> = {};
  for (let i = 0; i < count; i++) {
    const at = i % keys.length;
    let best: (typeof pool)[number] | undefined;
    let top = 0;
    for (const p of pool) {
      if ((cats[p.food.cat] ?? 0) >= 2 || out.some((o) => o.food.id === p.food.id)) continue;
      const v = ((p.part[at] * 2 + p.all * 0.15) / p.cost) * (EVERYDAY.test(p.food.id) ? 2 : 1);
      if (v > top) [top, best] = [v, p];
    }
    if (!best) break;
    cats[best.food.cat] = (cats[best.food.cat] ?? 0) + 1;
    out.push({ food: best.food, key: keys[at] });
  }
  return out;
}

export const fmt = (v: number | undefined): string => {
  if (v === undefined) return '–';
  if (v >= 100) return Math.round(v).toLocaleString('en-IN');
  if (v >= 10) return String(Math.round(v));
  return String(Math.round(v * 10) / 10);
};
