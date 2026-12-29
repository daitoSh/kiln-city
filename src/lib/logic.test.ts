import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fillers, lowIn, scale, total, type Food } from './nutrients.ts';
import { overLimit } from './supplements.ts';
import { describe } from './describe.ts';
import { index, search } from './search.ts';

const foods: Food[] = JSON.parse(readFileSync(new URL('../../assets/foods.json', import.meta.url), 'utf8'));
const rows = index(foods);
const need = { kcal: 2110, protein: 65, fibre: 32, iron: 19, calcium: 1000, magnesium: 440, zinc: 17, potassium: 3500, vita: 1000, vitc: 80, folate: 300, b1: 1.8, b2: 2.5, b3: 18, b6: 2.4 };

test('everyday words find the right food in the first results', () => {
  const cases: [string, RegExp][] = [
    ['roti', /Chapati/], ['chawal', /Boiled rice/], ['dahi', /Curd/], ['palak paneer', /Spinach paneer/], ['samosa', /samosa/i], ['golgappe', /Pani puri/],
    ['vada pav', /Vada pav/], ['rajma', /Boiled rajma|Kidney bean/], ['aloo paratha', /Potato parantha/], ['chole bhature', /Chole bhature/], ['anda', /egg/i],
    ['maggi', /Instant noodles/], ['banana', /Banana/], ['chai', /tea/i], ['dal makhani', /Dal makhani/], ['idli', /Idli/], ['poha', /Poha/], ['pani puri', /Pani puri/],
    ['chicken biryani', /Chicken biryani/], ['paneer butter masala', /butter sauce/], ['hakka noodles', /chowmein/], ['aloo tikki', /Aloo tikki/], ['dal chawal', /Dal chawal/], ['bhindi', /okra/i], ['jalebi', /Jalebi/], ['paneer', /Paneer/], ['doodh', /milk/i], ['gulab jamun', /Gulab/i], ['medu vada', /urad dal vada/],
  ];
  for (const [q, re] of cases) {
    const top = search(rows, q, 4).map((f) => f.name);
    assert.ok(top.some((n) => re.test(n)), `${q} -> ${top.join(' | ')}`);
  }
});

test('low list flags what a plain rice day misses', () => {
  const rice = scale(foods.find((f) => f.name === 'Boiled rice')!.n, 600);
  const low = lowIn(rice, need);
  for (const k of ['iron', 'calcium', 'vitc', 'fibre'] as const) assert.ok(low.includes(k), k);
});

test('missing values stay unknown, not zero', () => {
  const { sum, partial } = total([{ kcal: 100, b12: 1 }, { kcal: 50 }]);
  assert.equal(sum.kcal, 150);
  assert.equal(sum.b12, 1);
  assert.ok(partial.has('b12') && !partial.has('kcal'));
});

test('suggestions respect diet and fill gaps', () => {
  const s = fillers(foods, ['iron', 'calcium', 'vitc'], {}, need, 0);
  assert.equal(s.length, 6);
  assert.ok(s.every(({ food }) => food.diet === 0));
  console.log(s.map(({ food, key }) => `${food.name} (${key})`).join(', '));
});

test('typed meals are worked out without the server', () => {
  const say = (t: string) => describe(rows, t)?.map((p) => `${p.name} ${p.grams}`).join(' + ') ?? null;
  assert.equal(say('roti with 2 tbps ghee'), 'Chapati/Roti 36 + Ghee 28');
  assert.equal(say('2 rotis, a katori of dal and curd'), 'Chapati/Roti 72 + Washed moong dal 150 + Curd 150');
  assert.equal(say('1.5 cup rice'), 'Boiled rice 225');
  assert.equal(say('bread and butter'), 'White bread 28 + Butter 5');
  assert.equal(say('2 egg omelette'), 'Plain omelette/omlet 140');
  assert.equal(say('2 samosa with chutney'), 'Potato samosa 140 + Green chutney 15');
  assert.equal(say('100g paneer'), 'Paneer 100');
  assert.equal(say('3 idli + 1 glass chaas'), 'Idli 120 + Buttermilk 200');
  assert.equal(say('2 boiled eggs'), 'Boiled egg 100');
  assert.equal(say('something from my aunt zzqx'), null);
});

test('plain words point at real foods', () => {
  for (const w of ['rice', 'bread', 'dal', 'omelette', 'chutney', 'chai', 'coffee', 'milk', 'egg', 'aloo sabzi', 'paratha', 'chicken', 'mutton', 'fish', 'dosa', 'biryani', 'oil', 'noodles', 'bhindi', 'khichdi', 'pickle']) {
    const top = search(rows, w, 1)[0]?.name;
    assert.ok(top && /^(Boiled rice|White bread|Washed moong|Plain omel|Green chutney|Milk tea|Filter|Toned|Boiled egg|Potato curry|Plain|Chicken curry|Mutton korma|Fish curry|Vegetable|Cooking oil|Okra|Mango pickle)/.test(top), `${w} -> ${top}`);
  }
});

test('supplement warnings count food and pills together', () => {
  assert.deepEqual(overLimit({ iron: 20 }, { iron: 30 }).map((o) => o.key), ['iron']);
  assert.equal(overLimit({ iron: 60 }, {}).length, 0);
  assert.equal(overLimit({ magnesium: 500 }, { magnesium: 200 }).length, 0);
  assert.equal(overLimit({}, { vitd: 1500 })[0].max, 100);
});
