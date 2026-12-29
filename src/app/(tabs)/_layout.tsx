import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui';
import { tap } from '@/lib/feedback';
import { useStore } from '@/lib/store';
import { C, F } from '@/lib/theme';

export default function TabLayout() {
  const ins = useSafeAreaInsets();
  const { pal, game } = useStore();
  const icon = (name: string) => ({ color }: { color: unknown }) => <Icon name={name} color={String(color)} />;
  return (
    <Tabs screenListeners={{ tabPress: tap }} screenOptions={{
      headerShown: false, tabBarActiveTintColor: pal.accent, tabBarInactiveTintColor: C.soft, sceneStyle: { backgroundColor: C.bg },
      tabBarStyle: { backgroundColor: C.bg, borderTopColor: C.line, borderTopWidth: 1, height: 66 + ins.bottom, paddingTop: 6, paddingBottom: ins.bottom + 6 }, tabBarLabelStyle: { fontFamily: F.mid, fontSize: 12, lineHeight: 17 },
    }}>
      <Tabs.Screen name="index" options={{ title: game ? 'City' : 'Today', tabBarIcon: icon(game ? 'city' : 'food') }} />
      <Tabs.Screen name="food" options={{ title: game ? 'Food' : 'Diary', tabBarIcon: icon(game ? 'food' : 'write') }} />
      <Tabs.Screen name="nutrients" options={{ title: 'Nutrients', tabBarIcon: icon('nutrients') }} />
      <Tabs.Screen name="goals" options={{ title: 'Goals', tabBarIcon: icon('goals') }} />
    </Tabs>
  );
}
