import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { tap } from '@/lib/feedback';
import { fmt, INFO, LIMITS, type Key, type Nutrients } from '@/lib/nutrients';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

const ICONS: Record<string, string> = {
  city: 'M3 21V9h6v12M9 21V3h7v18M16 21v-9h5v9M2 21h20', food: 'M3 11h18a9 9 0 0 1-18 0zM8 7V3M12 7V3M16 7V3', nutrients: 'M5 21V11M12 21V3M19 21v-7', goals: 'M5 22V3h14l-4 5 4 5H5',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z', search: 'M16 16l5 5', back: 'M14 5l-7 7 7 7', close: 'M5 5l14 14M19 5L5 19', plus: 'M12 4v16M4 12h16', next: 'M10 5l7 7-7 7', check: 'M4 12l6 6L20 6',
  barcode: 'M4 5v14M8 5v14M11 5v14M15 5v14M18 5v14M20 5v14', water: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', pill: 'M9 4a5 5 0 0 1 7 7l-5 5a5 5 0 0 1-7-7zM7 7l6 6', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', write: 'M4 20h4L20 8l-4-4L4 16z', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', people: 'M3 20v-3a5 5 0 0 1 10 0v3M14 20v-3a5 5 0 0 1 7-4', trophy: 'M7 4h10v6a5 5 0 0 1-10 0zM12 15v5M8 20h8M7 6H3v2a4 4 0 0 0 4 4M17 6h4v2a4 4 0 0 1-4 4',
};
export function Icon({ name, size = 22, color = C.ink }: { name: string; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="square" aria-hidden>
      <Path d={ICONS[name]} />
      {name === 'camera' && <Circle cx={12} cy={13} r={4} />}
      {name === 'search' && <Circle cx={11} cy={11} r={7} />}
      {name === 'people' && <Circle cx={8} cy={7} r={3} />}
      {name === 'people' && <Circle cx={17} cy={8} r={2.5} />}
    </Svg>
  );
}

type TProps = TextProps & { v?: 'body' | 'mid' | 'bold' | 'title' | 'big' | 'small'; color?: string };
export function T({ v = 'body', color = C.ink, style, ...p }: TProps) {
  return <Text maxFontSizeMultiplier={1.5} accessibilityRole={v === 'title' || v === 'big' ? 'header' : undefined} {...p} style={[s[v], { color }, style]} />;
}

export function Button({ title, onPress, kind = 'main', icon, busy, disabled, style, label }: {
  title?: string; onPress: () => unknown; kind?: 'main' | 'line' | 'accent' | 'quiet'; icon?: string; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; label?: string;
}) {
  const { pal } = useStore();
  const [down, setDown] = useState(false);
  const off = busy || disabled;
  const solid = kind === 'main' || kind === 'accent';
  const bg = kind === 'main' ? C.ink : kind === 'accent' ? pal.accent : 'transparent';
  const fg = solid ? C.bg : C.ink;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label ?? title} accessibilityState={{ disabled: !!off, busy: !!busy }} disabled={off}
      onPressIn={() => setDown(true)} onPressOut={() => setDown(false)} onPress={() => { tap(); onPress(); }}
      style={[s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : 1 }, kind === 'line' && s.line, kind === 'quiet' && s.quiet,
        solid && { boxShadow: down ? '0 1px 0 #8d867e' : '0 4px 0 #8d867e', transform: [{ translateY: down ? 3 : 0 }] }, !solid && down && { backgroundColor: C.raised }, style]}>
      {busy ? <ActivityIndicator color={fg} /> : <>
        {icon && <Icon name={icon} color={fg} />}
        {title && <Text maxFontSizeMultiplier={1.3} style={[s.btnText, { color: fg }]}>{title}</Text>}
      </>}
    </Pressable>
  );
}

export function Row({ children, onPress, style, label }: { children: ReactNode; onPress?: () => unknown; style?: StyleProp<ViewStyle>; label?: string }) {
  if (!onPress) return <View style={[s.row, style]}>{children}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap(); onPress(); }} style={({ pressed }) => [s.row, pressed && { backgroundColor: C.raised }, style]}>
      {children}
    </Pressable>
  );
}

export function Bar({ value, color, track = C.line, height = 10, label }: { value: number; color?: string; track?: string; height?: number; label?: string }) {
  const { pal } = useStore();
  const pct = Math.max(0, Math.min(1, value || 0));
  return (
    <View accessible={!!label} accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }} style={{ height, backgroundColor: track }}>
      <View style={{ width: `${pct * 100}%`, height, backgroundColor: color ?? pal.bar }} />
    </View>
  );
}

export function Chips<V extends string | number>({ items, value, onChange, wrap, fit }: { items: { id: V; label: string }[]; value: V | null; onChange: (v: V) => void; wrap?: boolean; fit?: boolean }) {
  const body = items.map((i) => {
    const on = i.id === value;
    return (
      <Pressable key={i.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { tap(); onChange(i.id); }}
        style={[s.chip, fit && { flex: 1, paddingHorizontal: 2 }, on && { backgroundColor: C.ink, borderColor: C.ink }]}>
        <Text maxFontSizeMultiplier={fit ? 1.1 : 1.3} numberOfLines={1} style={[s.mid, fit && { fontSize: 15 }, { color: on ? C.bg : C.ink }]}>{i.label}</Text>
      </Pressable>
    );
  });
  if (fit) return <View style={{ flexDirection: 'row', gap: 6 }}>{body}</View>;
  if (wrap) return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{body}</View>;
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}>{body}</ScrollView>;
}

export function Field({ label, hint, suffix, style, ...p }: TextInputProps & { label: string; hint?: string; suffix?: string }) {
  const { pal } = useStore();
  const [on, setOn] = useState(false);
  return (
    <View style={[{ gap: 6 }, style]}>
      <T v="mid">{label}</T>
      <View style={[s.field, on && { borderColor: pal.accent }]}>
        <TextInput accessibilityLabel={label} placeholderTextColor={C.edge} selectionColor={pal.accent} {...p} onFocus={(e) => { setOn(true); p.onFocus?.(e); }} onBlur={(e) => { setOn(false); p.onBlur?.(e); }} style={s.input} />
        {suffix && <T color={C.soft}>{suffix}</T>}
      </View>
      {hint && <T v="small" color={C.soft}>{hint}</T>}
    </View>
  );
}

export function Sheet({ title, children, footer, scroll = true }: { title: string; children: ReactNode; footer?: ReactNode; scroll?: boolean }) {
  const ins = useSafeAreaInsets();
  const top = Platform.OS === 'ios' ? 14 : ins.top + 10;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={[s.head, { paddingTop: top }]}>
        <T v="title" style={{ flex: 1 }} numberOfLines={2}>{title}</T>
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={s.icon}><Icon name="close" /></Pressable>
      </View>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 18, paddingBottom: footer ? 24 : ins.bottom + 32 }}>{children}</ScrollView> : children}
      {footer && <View style={[s.foot, { paddingBottom: Math.max(ins.bottom, 16) + 4 }]}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

export function NutrientRow({ k, n, need, limit, unknown, compact }: { k: Key; n: Nutrients; need: Nutrients; limit: Nutrients; unknown?: boolean; compact?: boolean }) {
  const { pal } = useStore();
  const cap = LIMITS.includes(k);
  const goal = cap ? limit[k] : need[k];
  const v = n[k];
  const part = goal ? (v ?? 0) / goal : 0;
  const info = INFO[k];
  const over = cap && part > 1;
  return (
    <View style={{ gap: 6, paddingVertical: compact ? 7 : 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <T v="mid" style={{ flexShrink: 1 }}>{info.label}</T>
        <T color={v === undefined ? C.soft : over ? pal.accent : C.ink}>
          {v === undefined ? 'Not measured' : `${unknown ? 'At least ' : ''}${fmt(v)} of ${cap ? 'max ' : ''}${fmt(goal)} ${info.unit}`}
        </T>
      </View>
      <Bar value={part} height={compact ? 6 : 8} color={over ? pal.accent : cap ? C.edge : part >= 1 ? C.ink : pal.bar} label={`${info.label} ${Math.round(part * 100)} percent of ${cap ? 'limit' : 'need'}`} />
    </View>
  );
}

export const join = (keys: Key[]) => {
  const w = keys.map((k) => INFO[k].label.replace(/ \(.*\)/, '')).map((x, i) => (i && !x.startsWith('Vitamin') ? x.toLowerCase() : x));
  return w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}`;
};

const s = StyleSheet.create({
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23 }, small: { fontFamily: F.body, fontSize: 14, lineHeight: 20 }, mid: { fontFamily: F.mid, fontSize: 16, lineHeight: 22 },
  bold: { fontFamily: F.bold, fontSize: 17, lineHeight: 23 }, title: { fontFamily: F.title, fontSize: 28, lineHeight: 38 }, big: { fontFamily: F.title, fontSize: 88, lineHeight: 104 },
  btn: { minHeight: 56, borderRadius: 4, paddingHorizontal: 18, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  line: { borderWidth: 2, borderColor: C.ink }, quiet: { minHeight: 48 }, btnText: { fontFamily: F.bold, fontSize: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 10, borderTopWidth: 1, borderColor: C.line },
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 4, borderWidth: 1.5, borderColor: C.edge, alignItems: 'center', justifyContent: 'center' },
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.edge, borderRadius: 4, paddingHorizontal: 14, minHeight: 52, backgroundColor: C.raised },
  input: { flex: 1, minWidth: 0, color: C.ink, fontFamily: F.mid, fontSize: 17, paddingVertical: 12, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 8 }, icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  foot: { paddingHorizontal: 20, paddingTop: 14, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg, gap: 10 },
});
