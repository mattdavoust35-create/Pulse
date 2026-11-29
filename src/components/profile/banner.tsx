import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { color } from '@/theme/tokens';

export type ThemeKey = 'aurore' | 'ocean' | 'foret' | 'neon' | 'braise' | 'nuit';

/** Profile themes: three colours each, they slowly drift across the banner. */
export const THEMES: { key: ThemeKey; label: string; colors: [string, string, string] }[] = [
  { key: 'aurore', label: 'Aurore', colors: ['#FF7A1A', '#FF3D8B', '#8B5CF6'] },
  { key: 'ocean', label: 'Océan', colors: ['#0EA5E9', '#5B8CFF', '#1E1B4B'] },
  { key: 'foret', label: 'Forêt', colors: ['#3DDC97', '#14532D', '#FFB23F'] },
  { key: 'neon', label: 'Néon', colors: ['#C04CFD', '#00F0FF', '#FF3D8B'] },
  { key: 'braise', label: 'Braise', colors: ['#FF3D1A', '#FFB23F', '#3B0A0A'] },
  { key: 'nuit', label: 'Nuit', colors: ['#1E1B4B', '#8B5CF6', '#07080F'] },
];
export const themeOf = (k?: string | null) => THEMES.find((t) => t.key === k) ?? THEMES[0];

/**
 * The top of a profile: your banner photo if you set one, otherwise your theme as a living,
 * slowly moving gradient. Fades into the page background at the bottom.
 */
export function ProfileBanner({ height, theme, photo }: { height: number; theme?: string | null; photo?: string }) {
  const t = themeOf(theme);
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.set(withRepeat(withTiming(1, { duration: 9000, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [drift]);
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: -120 + drift.value * 120 }, { rotate: `${drift.value * 8}deg` }] }));
  const b = useAnimatedStyle(() => ({ opacity: 0.35 + drift.value * 0.5, transform: [{ translateX: drift.value * -80 }] }));

  return (
    <View style={[styles.wrap, { height }]} pointerEvents="none">
      {photo ? (
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="Bannière du profil" />
      ) : (
        <>
          <LinearGradient colors={[t.colors[2], t.colors[0]]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Animated.View style={[styles.layer, a]}>
            <LinearGradient colors={[t.colors[0], t.colors[1], 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <Animated.View style={[styles.layer, b]}>
            <LinearGradient colors={['transparent', t.colors[1], t.colors[2]]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </>
      )}
      <LinearGradient colors={['rgba(7,8,15,0)', color.bg]} start={{ x: 0.5, y: 0.35 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden' },
  layer: { position: 'absolute', top: -60, bottom: -60, left: -160, right: -160 },
});
