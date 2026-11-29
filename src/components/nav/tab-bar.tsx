import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { color, font, gradient } from '@/theme/tokens';
import { MiniPlayer } from './mini-player';

const TABS: Record<string, { label: string; icon: keyof typeof Icon }> = {
  index: { label: 'Accueil', icon: 'Home' },
  discover: { label: 'Découvrir', icon: 'Search' },
  create: { label: 'Créer', icon: 'Plus' },
  rooms: { label: 'Espaces', icon: 'Rooms' },
  profile: { label: 'Profil', icon: 'User' },
};

/** Floating glass navigation with the glowing create button in the middle. */
export function FloatingTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]} pointerEvents="box-none">
      <MiniPlayer />
      <Glass strong intensity={40} style={styles.bar}>
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const meta = TABS[route.name];
            if (!meta) return null;
            const focused = state.index === index;
            if (route.name === 'create') return <CreateButton key={route.key} />;
            const I = Icon[meta.icon];
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={meta.label}
                onPress={() => {
                  tap();
                  if (!focused) navigateToTab(route.key);
                }}
                style={styles.item}>
                <I size={24} color={focused ? color.text : color.textMute} filled={focused && meta.icon === 'Home'} />
                {focused ? (
                  <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.dot} />
                ) : (
                  <Text style={styles.label}>{meta.label}</Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </Glass>
    </View>
  );
}

function CreateButton() {
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [glow]);
  const halo = useAnimatedStyle(() => ({ opacity: 0.35 + glow.value * 0.4, transform: [{ scale: 1 + glow.value * 0.12 }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Créer une publication"
      onPress={() => {
        tap();
        router.push('/compose');
      }}
      style={({ pressed }) => [styles.createWrap, pressed && { transform: [{ scale: 0.94 }] }]}>
      <Animated.View style={[styles.halo, halo]}>
        <LinearGradient colors={gradient.pulse} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={styles.create}>
        <LinearGradient colors={['#2A1A3E', '#160F26']} style={StyleSheet.absoluteFill} />
        <View style={styles.createRing}>
          <Icon.Plus size={26} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingHorizontal: 14 },
  bar: { width: '100%', maxWidth: 520, borderRadius: 30 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', height: 68, paddingHorizontal: 6 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 60, gap: 4 },
  label: { fontFamily: font.bodyMedium, fontSize: 10.5, color: color.textMute },
  dot: { width: 18, height: 4, borderRadius: 2 },
  createWrap: { width: 64, height: 64, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 58, height: 58, borderRadius: 29, overflow: 'hidden' },
  create: { width: 54, height: 54, borderRadius: 27, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  createRing: { width: 54, height: 54, borderRadius: 27, borderWidth: 2, borderColor: 'rgba(255,170,120,0.85)', alignItems: 'center', justifyContent: 'center' },
});
