import raw from '../../assets/foods.json';
import type { Food } from './nutrients.ts';
import { index } from './search.ts';

export const FOODS = raw as unknown as Food[];
export const CATEGORIES = ['Breakfast', 'Breads', 'Rice', 'Dal & legumes', 'Sabzi', 'Meat & fish', 'Snacks', 'Sweets', 'Drinks', 'Dairy & eggs', 'Fruit', 'Vegetables', 'Nuts & seeds', 'Soups & salads', 'Chutneys & pickles', 'Basics'];
const baseRows = index(FOODS);
const byId = new Map(FOODS.map((f) => [f.id, f]));

export type DbFood = Omit<Food, 'g'> & { unit_g: number };
export const fromDb = ({ unit_g, ...f }: DbFood): Food => ({ ...f, g: Number(unit_g) });
export const rowsWith = (mine: Food[]) => [...index(mine), ...baseRows];
export const findFood = (id: string | null, mine: Food[]) => (id ? byId.get(id) ?? mine.find((f) => f.id === id) : undefined);

export const SOURCE: Record<string, string> = {
  INDB: 'Indian Nutrient Databank recipe',
  'INDB*': 'Indian Nutrient Databank recipe, corrected for frying oil left in the pan',
  USDA: 'USDA FoodData Central',
  Recipe: 'Worked out from ingredients in this app’s database',
  'My recipe': 'Your recipe',
  'My food': 'You entered these values',
  Label: 'Product label, from Open Food Facts',
  'Photo estimate': 'Estimated from your photo. Less certain than a database food',
};
