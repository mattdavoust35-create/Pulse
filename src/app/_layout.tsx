import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Sora_600SemiBold, Sora_700Bold } from '@expo-google-fonts/sora';
import { useFonts } from 'expo-font';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PlayerProvider } from '@/audio/player';
import { SheetProvider } from '@/components/ui/sheet';
import { ToastProvider } from '@/components/ui/toast';
import '@/lib/invite'; // reads ?invite= from the address before the router changes it
import { NotificationsProvider } from '@/lib/notifications';
import { SessionProvider, useSession } from '@/lib/session';
import { color } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.bg, card: color.bg, primary: color.orange, text: color.text } };

export default function RootLayout() {
  const [loaded] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Sora_600SemiBold, Sora_700Bold });
  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);
  if (!loaded) return <View style={{ flex: 1, backgroundColor: color.bg }} />;

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
          <PlayerProvider>
            <ToastProvider>
              <StatusBar style="light" />
              <SessionProvider>
                <NotificationsProvider>
                  <SheetProvider>
                    <AppStack />
                  </SheetProvider>
                </NotificationsProvider>
              </SessionProvider>
            </ToastProvider>
          </PlayerProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/** Signed out → sign-in screen; signed in without a profile → onboarding; otherwise the app. */
function AppStack() {
  const { ready, session, profile } = useSession();
  if (!ready) return <View style={{ flex: 1, backgroundColor: color.bg }} />;
  const inApp = !!session && !!profile;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'fade' }}>
      <Stack.Protected guard={inApp}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="compose" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="post/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="profile-edit" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="settings" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="u/[handle]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="chat/[id]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="c/[slug]" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="story-new" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="story/[userId]" options={{ animation: 'fade' }} />
        <Stack.Screen name="notifications" options={{ animation: 'slide_from_right' }} />
        <Stack.Screen name="messages" options={{ animation: 'slide_from_right' }} />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="auth" />
      </Stack.Protected>
      <Stack.Protected guard={!!session && !profile}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}
