import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fillers, lowIn, scale, total, type Food } from './nutrients.ts';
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
