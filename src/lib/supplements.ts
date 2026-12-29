import type { Key, Nutrients } from './nutrients.ts';

export const PRESETS: { name: string; dose: string; keys: Key[]; tip: string }[] = [
  { name: 'Creatine', dose: '3 g', keys: [], tip: '3 to 5 g a day is the usual amount for healthy adults. Any time of day works. It can add a kilo or so of water weight.' },
  { name: 'Multivitamin', dose: '1 tablet', keys: ['iron', 'zinc', 'vitd', 'b12', 'vitc', 'folate'], tip: 'Copy the amounts per tablet from the label.' },
  { name: 'Vitamin D', dose: '1 tablet', keys: ['vitd'], tip: '1,000 IU is 25 µg. Weekly 60,000 IU sachets are for prescribed use.' },
  { name: 'Vitamin B12', dose: '1 tablet', keys: ['b12'], tip: 'Worth asking about if you eat no meat or eggs.' },
  { name: 'Iron', dose: '1 tablet', keys: ['iron'], tip: 'Take iron only if a blood test showed you need it.' },
  { name: 'Calcium', dose: '1 tablet', keys: ['calcium'], tip: 'Enter the elemental calcium shown on the label.' },
  { name: 'Magnesium', dose: '1 tablet', keys: ['magnesium'], tip: 'Enter the elemental magnesium shown on the label.' },
  { name: 'Zinc', dose: '1 tablet', keys: ['zinc'], tip: 'Enter the elemental zinc shown on the label.' },
  { name: 'Omega-3', dose: '1 capsule', keys: [], tip: 'Fish oil or algae oil.' },
  { name: 'Other', dose: '', keys: ['vitd', 'b12', 'iron', 'calcium', 'zinc', 'magnesium', 'vitc', 'folate'], tip: 'Fill in only what the label lists.' },
];

const TOTAL_MAX: Nutrients = { iron: 45, zinc: 40, calcium: 2500, vitc: 2000, vitd: 100 };
const PILL_MAX: Nutrients = { magnesium: 350, folate: 1000, vita: 3000, b6: 100 };

export function overLimit(food: Nutrients, pills: Nutrients): { key: Key; amount: number; max: number }[] {
  const out: { key: Key; amount: number; max: number }[] = [];
  for (const [k, max] of Object.entries(TOTAL_MAX) as [Key, number][]) if ((pills[k] ?? 0) > 0 && (food[k] ?? 0) + pills[k]! > max) out.push({ key: k, amount: (food[k] ?? 0) + pills[k]!, max });
  for (const [k, max] of Object.entries(PILL_MAX) as [Key, number][]) if ((pills[k] ?? 0) > max) out.push({ key: k, amount: pills[k]!, max });
  return out;
}
