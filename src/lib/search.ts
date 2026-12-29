import type { Food } from './nutrients.ts';

const WORDS: Record<string, string> = {
  chawal: 'rice', roti: 'chapati', phulka: 'chapati', fulka: 'chapati', chole: 'chickpeas', chana: 'channa', chhole: 'chickpeas', rajma: 'rajmah',
  gobi: 'gobhi', paratha: 'parantha', puri: 'poori', dahi: 'curd', egg: 'egg', anda: 'egg', omelet: 'omelette', omlet: 'omelette', brinjal: 'baingan',
  ladyfinger: 'okra', khichdi: 'khichri', khichadi: 'khichri', maggie: 'maggi', golgappa: 'pani', tea: 'chai', biryani: 'biryani', briyani: 'biryani',
};

export const norm = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/ph/g, 'f').replace(/w/g, 'v').replace(/z/g, 'j')
    .replace(/(.)\1/g, '$1').replace(/\s+/g, ' ').trim();

const COMMON = new Set(['Chapati/Roti', 'Boiled rice', 'Curd', 'Paneer', 'Toned milk', 'Full cream milk', 'Boiled egg', 'Milk tea with sugar', 'Washed moong dal', 'Potato samosa', 'Idli', 'Plain dosa',
  'Masala dosa', 'Poha', 'Banana', 'Apple', 'Potato parantha/paratha', 'Plain parantha/paratha', 'Spinach paneer', 'Chicken curry', 'Chicken biryani', 'Kidney bean curry', 'Sambar', 'Naan', 'Poori', 'Semolina upma', 'Dal makhani', 'Butter chicken']);
const PLAIN: Record<string, string> = Object.fromEntries(Object.entries({
  'Boiled rice': 'rice, chawal, white rice', 'White bread': 'bread', 'Washed moong dal': 'dal, daal, yellow dal', 'Plain omelette/omlet': 'omelette, omelet, omlet, egg omelette', 'Green chutney': 'chutney, hari chutney',
  'Milk tea with sugar': 'tea, chai', 'Filter coffee': 'coffee', 'Toned milk': 'milk, doodh', 'Boiled egg': 'egg, eggs, anda', 'Potato curry': 'aloo sabzi, aloo ki sabzi, aloo', 'Plain parantha/paratha': 'paratha, parantha, parathas',
  'Chicken curry': 'chicken', 'Mutton korma': 'mutton', 'Fish curry': 'fish', 'Plain dosa': 'dosa', 'Potato samosa': 'samosa, samosas', 'Chapati/Roti': 'roti, rotis, chapati, chapatis, phulka', 'Poori': 'puri, poori, puris', 'Vegetable biryani/biriyani': 'biryani',
  'Cooking oil': 'oil', 'Vegetable chowmein': 'noodles, chowmein', 'Curd': 'curd, dahi, yogurt', 'Okra/Lady\'s fingers fry': 'bhindi, okra', 'Plain khitchdi': 'khichdi, khichri', 'Mango pickle': 'pickle, achar', 'Cucumber': 'kheera',
}).flatMap(([food, words]) => words.split(', ').map((w) => [w, food])));
type Row = { food: Food; name: string; words: string[]; all: string };
export const index = (foods: Food[]): Row[] =>
  foods.map((food) => {
    const name = norm(food.name);
    const all = norm(`${food.name} ${food.alt}`);
    return { food, name, all, words: all.split(' ') };
  });

export function search(rows: Row[], query: string, limit = 40): Food[] {
  const terms = query.toLowerCase().split(/[^a-z0-9]+/i).filter(Boolean).map((t) => ({ a: norm(t), b: WORDS[t] ? norm(WORDS[t]) : '' }));
  if (!terms.length) return [];
  const whole = norm(query);
  const plain = PLAIN[query.trim().toLowerCase()];
  const out: { food: Food; s: number }[] = [];
  for (const r of rows) {
    let s = 0;
    for (const { a, b } of terms) {
      const hit = (t: string) => (!t ? 0 : r.words.includes(t) ? 10 : r.words.some((w) => w.startsWith(t)) ? 6 : t.length > 4 && r.words.some((w) => w.startsWith(t.replace(/[aeiou]$/, ''))) ? 5 : t.length > 3 && r.all.includes(t) ? 2 : 0);
      const v = Math.max(hit(a), hit(b) * 0.9);
      if (!v) { s = 0; break; }
      s += v;
    }
    if (!s && r.food.name !== plain) continue;
    if (r.name === whole) s += 20;
    else if (r.name.startsWith(whole)) s += 6;
    if (/^[UM]/.test(r.food.id)) s += 3;
    if (COMMON.has(r.food.name)) s += 6;
    if (r.food.src === 'My recipe' || r.food.src === 'My food') s += 5;
    if (r.food.name === plain) s += 40;
    out.push({ food: r.food, s: s - r.words.length * 0.15 });
  }
  return out.sort((x, y) => y.s - x.s).slice(0, limit).map((x) => x.food);
}
