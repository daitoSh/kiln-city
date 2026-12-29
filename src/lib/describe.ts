import type { Food } from './nutrients.ts';
import { index, search } from './search.ts';

const COUNT: Record<string, number> = { a: 1, an: 1, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, five: 5, paanch: 5, six: 6, half: 0.5, aadha: 0.5, '½': 0.5 };
const UNITS: [RegExp, number][] = [
  [/^(g|gm|gms|gram|grams|ml)$/, 1], [/^(kg|l|litre|liter)$/, 1000], [/^(tbsp|tbps|tbs|tablespoons?)$/, 15], [/^(tsp|teaspoons?|chammach|chamach|spoons?)$/, 5],
  [/^(katoris?|bowls?|cups?|plates?|glass|glasses)$/, 0], [/^(pieces?|pcs|pc|slices?|nos?|scoops?|servings?)$/, 0],
];
const HOLDS: Record<string, number> = { katori: 150, bowl: 200, cup: 150, glass: 200, plate: 250 };
const FILLER = /^(of|some|ke|ka|ki|saath|fresh|hot|homemade|ate|had|i|my|small|medium|large|big)$/;
const LOOSE = /^(ghee|butter|cooking oil|mustard oil|sugar|honey|jaggery|peanut butter)$/i;

export type Part = { food_id: string; name: string; grams: number; grams_low: number; grams_high: number; reason: string; per_100g: null; kcal: number };

export function describe(rows: ReturnType<typeof index>, text: string): Part[] | null {
  const whole = search(rows, text, 1)[0];
  if (whole && !/\d/.test(text) && whole.name.toLowerCase() === text.trim().toLowerCase()) return [part(whole, 1, null)];
  const out: Part[] = [];
  for (const chunk of text.toLowerCase().split(/\s*(?:,|\+|&|\bwith\b|\band\b|\baur\b|\bplus\b|\n)\s*/).filter(Boolean)) {
    const words = chunk.replace(/(\d)([a-z])/g, '$1 $2').split(/\s+/).filter(Boolean);
    let count: number | null = null;
    let unit: string | null = null;
    const rest: string[] = [];
    for (const w of words) {
      const n = /^\d+(\.\d+)?$/.test(w) ? Number(w) : /^\d+\/\d+$/.test(w) ? Number(w.split('/')[0]) / (Number(w.split('/')[1]) || 1) : COUNT[w];
      if (n !== undefined && !rest.length) count = count !== null && n < 1 && n > 0 ? count + n : n;
      else if (!unit && UNITS.some(([re]) => re.test(w))) unit = w;
      else if (!FILLER.test(w)) rest.push(w);
    }
    if (!rest.length) return null;
    const name = rest.join(' ');
    const food = search(rows, name, 1)[0] ?? search(rows, name.replace(/s$/, ''), 1)[0];
    if (!food || (count !== null && count <= 0)) return null;
    const p = part(food, count ?? 1, unit);
    if (food.name.startsWith('Plain omelette') && /^eggs? /.test(name)) p.grams = p.grams_low = p.grams_high = Math.round((count ?? 2) * 70);
    if (p.grams > 3000) return null;
    out.push(p);
  }
  return out.length ? out : null;
}

function part(food: Food, count: number, unit: string | null): Part {
  const hit = unit ? UNITS.find(([re]) => re.test(unit)) : undefined;
  let each = hit?.[1] || 0;
  if (unit && !each) {
    const base = unit.replace(/es$|s$/, '').replace(/^glas$/, 'glass');
    each = HOLDS[base] && !food.unit.includes(base) ? HOLDS[base] : food.g;
  }
  if (!each) each = food.g;
  if (each === 15 && LOOSE.test(food.name)) each = food.name === 'Honey' ? 21 : food.name === 'Sugar' ? 12 : 14;
  const grams = Math.max(1, Math.round(each * count));
  return { food_id: food.id, name: food.name, grams, grams_low: grams, grams_high: grams, reason: unit ? `${count} ${unit}` : `${count} ${food.unit}`, per_100g: null, kcal: food.n.kcal ?? 0 };
}
