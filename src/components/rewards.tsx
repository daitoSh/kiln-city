import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, FadeOutUp, SlideInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hush, play } from '@/lib/feedback';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { C, RARITY } from '@/lib/theme';
import { Badge } from './badge';
import { Skyline } from './skyline';
import { Button, T } from './ui';

export function ToastHost() {
  const { toast, clearToast, pal } = useStore();
  const ins = useSafeAreaInsets();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clearToast, toast.kind === 'error' ? 5000 : 2200);
    return () => clearTimeout(t);
  }, [toast, clearToast]);
  if (!toast) return null;
  const xp = toast.kind === 'xp';
  return (
    <Animated.View key={toast.id} entering={FadeInDown.duration(220)} exiting={FadeOutUp.duration(160)} style={[s.toast, { top: ins.top + 10 }]}>
      <Pressable accessibilityRole="alert" onPress={clearToast} style={[s.toastIn, { backgroundColor: xp ? pal.accent : C.ink }]}>
        <T v="bold" color={C.bg} style={{ textAlign: 'center' }}>{toast.text}</T>
      </Pressable>
    </Animated.View>
  );
}

export function RevealHost() {
  const { home, game, pal, reload } = useStore();
  const [done, setDone] = useState<string[]>([]);
  const next = game ? home?.reveals.find((r) => !done.includes(r.id)) : undefined;
  const sound = home?.profile.sound_on ?? false;
  const mythic = next?.rarity === 'mythic';
  const left = home?.reveals.filter((r) => !done.includes(r.id)).length ?? 0;
  useEffect(() => {
    if (next) play(mythic ? 'mythic' : 'reward', sound);
  }, [next?.id]);
  if (!next) return null;
  const close = (all: boolean) => {
    hush();
    const ids = all ? home!.reveals.map((r) => r.id) : [next.id];
    setDone((d) => [...d, ...ids]);
    supabase.rpc('see_awards', { ids }).then(() => { if (all || left === 1) reload(); });
  };
  const r = RARITY[next.rarity];
  return (
    <Modal transparent visible animationType="fade" onRequestClose={() => close(false)}>
      {mythic ? <Mythic title={next.title} how={next.how} seq={next.seq} onClose={() => close(false)} pal={pal} /> : (
        <Pressable accessibilityLabel="Skip" style={s.veil} onPress={() => close(false)}>
          <Animated.View entering={SlideInDown.duration(320).easing(Easing.out(Easing.cubic))} style={[s.card, { borderColor: r.color }]}>
            <Animated.View entering={ZoomIn.delay(160).duration(320)}><Badge rarity={next.rarity} id={next.id} size={112} /></Animated.View>
            <T v="mid" color={r.color}>{r.label}</T>
            <T v="title" style={{ textAlign: 'center' }}>{next.title}</T>
            <T color={C.soft} style={{ textAlign: 'center' }}>{next.how}. You are number {next.seq} to earn this.</T>
            <Button title="Keep going" onPress={() => close(false)} style={{ alignSelf: 'stretch', marginTop: 8 }} />
            {left > 1 && <Button kind="quiet" title={`Skip all ${left}`} onPress={() => close(true)} />}
          </Animated.View>
        </Pressable>
      )}
    </Modal>
  );
}

function Mythic({ title, how, seq, onClose, pal }: { title: string; how: string; seq: number; onClose: () => void; pal: ReturnType<typeof useStore>['pal'] }) {
  const still = useReducedMotion();
  const rise = useSharedValue(still ? 1 : 0);
  const [lit, setLit] = useState(still ? 10 : 0);
  useEffect(() => {
    rise.value = withTiming(1, { duration: 1600, easing: Easing.out(Easing.cubic) });
    if (still) return;
    const t = setInterval(() => setLit((n) => (n >= 10 ? n : n + 1)), 170);
    return () => clearInterval(t);
  }, []);
  const city = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - rise.value) * 120 }] }));
  const sky = useAnimatedStyle(() => ({ opacity: rise.value }));
  return (
    <Pressable accessibilityLabel="Skip" onPress={onClose} style={{ flex: 1, backgroundColor: C.bg }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: pal.sky }, sky]} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
        <Animated.View entering={ZoomIn.delay(700).duration(600)}><Badge rarity="mythic" id={title} size={150} /></Animated.View>
        <Animated.View entering={FadeIn.delay(1200).duration(500)} style={{ alignItems: 'center', gap: 6 }}>
          <T v="mid" color={pal.on}>Mythic</T>
          <T v="title" color={pal.on} style={{ fontSize: 44, lineHeight: 58, textAlign: 'center' }}>{title}</T>
          <T v="bold" color={pal.on}>#{seq} to earn this</T>
          <T color={pal.on} style={{ textAlign: 'center' }}>{how}</T>
        </Animated.View>
      </View>
      <Animated.View style={city}><Skyline restored={lit} spark={0} pal={pal} height={260} /></Animated.View>
      <View style={{ backgroundColor: C.bg, padding: 24, paddingBottom: 40 }}><Button title="Stand here a while, then go" onPress={onClose} /></View>
    </Pressable>
  );
}

export function MythicFrame({ children, on, color }: { children: React.ReactNode; on: boolean; color: string }) {
  const still = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (on && !still) t.value = withDelay(300, withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [on, still]);
  const st = useAnimatedStyle(() => ({ borderColor: color, opacity: 0.45 + 0.55 * t.value, transform: [{ scale: 1 + 0.04 * t.value }] }));
  return (
    <View style={{ padding: 6 }}>
      {on && <Animated.View style={[StyleSheet.absoluteFill, { borderWidth: 3, borderRadius: 6 }, st]} />}
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  toast: { position: 'absolute', left: 20, right: 20, alignItems: 'center', zIndex: 50 },
  toastIn: { borderRadius: 4, paddingHorizontal: 20, paddingVertical: 12, maxWidth: 420, boxShadow: '0 4px 0 #0c0b0b' },
  veil: { flex: 1, backgroundColor: 'rgba(12,11,11,.88)', justifyContent: 'center', padding: 24 },
  card: { backgroundColor: C.raised, borderWidth: 2, borderRadius: 6, padding: 24, alignItems: 'center', gap: 8, width: '100%', maxWidth: 420, alignSelf: 'center' },
});
