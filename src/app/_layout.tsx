import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_800ExtraBold } from '@expo-google-fonts/archivo/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { RevealHost, ToastHost } from '@/components/rewards';
import { Button, T } from '@/components/ui';
import { StoreProvider, useStore } from '@/lib/store';
import { C } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const [fonts, failed] = useFonts({ Anton_400Regular, Archivo_400Regular, Archivo_600SemiBold, Archivo_800ExtraBold });
  if (!fonts && !failed) return null;
  return <StoreProvider><Nav /></StoreProvider>;
}

function Nav() {
  const { session, ready, home, offline, reload } = useStore();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  if (session && !home && offline) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 28, gap: 16 }}>
        <T v="title">Can’t reach the city</T>
        <T color={C.soft}>Check your connection. Everything you logged is safe.</T>
        <Button title="Try again" onPress={reload} />
      </View>
    );
  }
  const modal = { presentation: 'modal' as const };
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, ...(Platform.OS === 'web' ? { maxWidth: 520, width: '100%', alignSelf: 'center' } : null) }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
        <Stack.Protected guard={!session}><Stack.Screen name="sign-in" /></Stack.Protected>
        <Stack.Protected guard={!!session && !home}><Stack.Screen name="setup" /></Stack.Protected>
        <Stack.Protected guard={!!session && !!home}>
          <Stack.Screen name="(tabs)" />
          {['add', 'food/[id]', 'snap', 'barcode', 'custom', 'recipe', 'workout', 'weight', 'water', 'supplements', 'districts', 'awards', 'friends', 'settings', 'profile'].map((n) => <Stack.Screen key={n} name={n} options={modal} />)}
        </Stack.Protected>
      </Stack>
      <ToastHost />
      <RevealHost />
    </View>
  );
}
