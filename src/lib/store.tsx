import type { Session } from '@supabase/supabase-js';
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { play } from './feedback';
import { fromDb, rowsWith, type DbFood } from './foods';
import { total, type Food, type Nutrients, type Targets } from './nutrients';
import { supabase } from './supabase';
import { PALETTES, type Palette } from './theme';

export type Meal = 'breakfast' | 'lunch' | 'snack' | 'dinner';
export type Log = { id: string; day: string; meal: Meal; food_id: string | null; name: string; grams: number; n: Nutrients; kcal: number; protein: number; late: boolean };
export type Profile = {
  id: string; name: string; sex: 'm' | 'f'; birth: string; height_cm: number; weight_kg: number; activity: number; goal: 'lose' | 'maintain' | 'gain';
  target_kg: number | null; target_date: string | null; diet: 0 | 1 | 2; tz: string; game_on: boolean; sound_on: boolean; board_on: boolean; theme: string; gear: string | null; water_goal: number | null; code: string;
};
export type Supplement = { id: string; name: string; dose: string; n: Nutrients; taken: boolean; active: boolean };
export type District = { id: string; name: string; cost: number; chapter: string; story: string | null; restored: boolean; unlock_kind: 'theme' | 'gear'; unlock_id: string; unlock_name: string };
export type Reveal = { id: string; title: string; how: string; rarity: string; seq: number };
export type Home = {
  today: string; day: string; profile: Profile; targets: Targets; logs: Log[]; workouts: { id: string; kind: string; minutes: number }[];
  water: number; supplements: Supplement[];
  level: { level: number; into: number; need: number; total: number }; sparks: number; streak: number; logged_days: number; check_in: boolean; calorie_xp_yesterday: boolean;
  quests: { id: string; title: string; metric: string; progress: number; goal: number; done: boolean }[];
  boss: { name: string; intro: string; hp: number; damage: number; beaten: boolean } | null;
  districts: District[]; reveals: Reveal[]; has_mythic: boolean; mythic_seq: number | null;
  rules: Record<string, { label: string; xp: number; sparks: number; cap: number }>;
};
type Toast = { id: number; text: string; kind: 'xp' | 'info' | 'error' };
type Store = {
  session: Session | null; ready: boolean; home: Home | null; day: string | null; setDay: (d: string) => void; offline: boolean;
  mine: Food[]; recent: { food_id: string; grams: number }[]; rows: ReturnType<typeof rowsWith>;
  act: <T>(fn: () => PromiseLike<{ data?: T; error: { message: string } | null }>, opts?: { quiet?: boolean }) => Promise<{ ok: boolean; data?: T }>;
  reload: () => Promise<void>; toast: Toast | null; say: (text: string, kind?: Toast['kind']) => void; clearToast: () => void;
  sum: Nutrients; eaten: Nutrients; pills: Nutrients; partial: ReturnType<typeof total>['partial']; pal: Palette; game: boolean;
};
const Ctx = createContext<Store | null>(null);
export const useStore = () => use(Ctx)!;

export const readable = (m: string) =>
  /network|fetch/i.test(m) ? 'No connection. Nothing was saved. Try again when you are online.'
    : /violates|syntax|column|relation|permission|JWT/i.test(m) ? 'Something went wrong. Please try again.' : m;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [home, setHome] = useState<Home | null>(null);
  const [day, setDayState] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const [mine, setMine] = useState<Food[]>([]);
  const [recent, setRecent] = useState<Store['recent']>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const last = useRef<Home | null>(null);
  const dayRef = useRef<string | null>(null);
  const uid = session?.user.id;

  const say = useCallback((text: string, kind: Toast['kind'] = 'info') => setToast({ id: Date.now(), text, kind }), []);
  const clearToast = useCallback(() => setToast(null), []);

  const load = useCallback(async (settle: boolean) => {
    if (settle) await supabase.rpc('settle');
    const { data, error } = await supabase.rpc('home', dayRef.current ? { d: dayRef.current } : {});
    if (error) return setOffline(true);
    setOffline(false);
    const next = data as Home | null;
    const prev = last.current;
    last.current = next;
    setHome(next);
    if (next && prev && next.profile.id === prev.profile.id && next.profile.game_on) {
      const xp = next.level.total - prev.level.total;
      const sp = next.sparks - prev.sparks;
      if (next.level.level > prev.level.level) {
        say(`Level ${next.level.level}`, 'xp');
        play('reward', next.profile.sound_on);
      } else if (xp > 0) {
        say(`+${xp} XP${sp > 0 ? `  +${sp} Sparks` : ''}`, 'xp');
        play('tick', next.profile.sound_on);
      }
    }
  }, [say]);

  const loadFoods = useCallback(async () => {
    const [a, b] = await Promise.all([
      supabase.from('foods').select('id,name,alt,cat,unit,unit_g,diet,src,n').not('owner', 'is', null),
      supabase.rpc('recent_foods'),
    ]);
    if (a.data) setMine((a.data as unknown as DbFood[]).map(fromDb));
    if (b.data) setRecent((b.data as Store['recent']).map((r) => ({ ...r, grams: Number(r.grams) })));
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (!data.session) setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    dayRef.current = null;
    setDayState(null);
    last.current = null;
    setHome(null);
    if (!uid) {
      setMine([]);
      setRecent([]);
      return;
    }
    setReady(false);
    Promise.all([load(true), loadFoods()]).finally(() => setReady(true));
    const sub = AppState.addEventListener('change', (s) => s === 'active' && load(true));
    return () => sub.remove();
  }, [uid, load, loadFoods]);

  const setDay = useCallback((d: string) => {
    const v = d === last.current?.today ? null : d;
    dayRef.current = v;
    setDayState(v);
    load(false);
  }, [load]);

  const act = useCallback<Store['act']>(async (fn, opts) => {
    try {
      const { data, error } = await fn();
      if (error) {
        say(readable(error.message), 'error');
        return { ok: false };
      }
      await Promise.all([load(false), opts?.quiet ? null : loadFoods()]);
      return { ok: true, data };
    } catch (e) {
      say(readable(String(e)), 'error');
      return { ok: false };
    }
  }, [load, loadFoods, say]);

  const reload = useCallback(async () => {
    await Promise.all([load(true), loadFoods()]);
  }, [load, loadFoods]);
  const rows = useMemo(() => rowsWith(mine), [mine]);
  const { eaten, pills, sum, partial } = useMemo(() => {
    const food = total((home?.logs ?? []).map((l) => l.n));
    const extra = total((home?.supplements ?? []).filter((s) => s.taken).map((s) => s.n)).sum;
    const both = { ...food.sum };
    for (const [k, v] of Object.entries(extra)) both[k as keyof Nutrients] = (both[k as keyof Nutrients] ?? 0) + v!;
    return { eaten: food.sum, pills: extra, sum: both, partial: food.partial };
  }, [home]);
  const pal = PALETTES[home?.profile.theme ?? 'alert'] ?? PALETTES.alert;

  return (
    <Ctx value={{ session, ready, home, day, setDay, offline, mine, recent, rows, act, reload, toast, say, clearToast, sum, eaten, pills, partial, pal, game: home?.profile.game_on ?? true }}>
      {children}
    </Ctx>
  );
}

export const shift = (d: string, by: number) => {
  const [y, m, x] = d.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, x + by)).toISOString().slice(0, 10);
};
export const dayName = (d: string, today: string) =>
  d === today ? 'Today' : d === shift(today, -1) ? 'Yesterday'
    : new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
export const niceDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const mealNow = (): Meal => {
  const h = new Date().getHours();
  return h >= 4 && h < 11 ? 'breakfast' : h >= 11 && h < 16 ? 'lunch' : h >= 16 && h < 19 ? 'snack' : 'dinner';
};
export const MEALS: { id: Meal; label: string }[] = [
  { id: 'breakfast', label: 'Breakfast' }, { id: 'lunch', label: 'Lunch' }, { id: 'snack', label: 'Snacks' }, { id: 'dinner', label: 'Dinner' },
];
