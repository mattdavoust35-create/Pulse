import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming, Easing } from 'react-native-reanimated';

import type { User } from '@/data/types';
import { color, font, gradient } from '@/theme/tokens';

type Props = { user: User; size?: number; ring?: 'none' | 'story' | 'seen'; speaking?: boolean };

/** Round avatar with the signature gradient ring; pulses softly while the person is speaking. */
export function Avatar({ user, size = 44, ring = 'none', speaking = false }: Props) {
  const pad = ring === 'none' ? 0 : Math.max(2, Math.round(size * 0.06));
  const inner = size - pad * 2;
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (speaking) pulse.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }), -1, false);
    else {
      cancelAnimation(pulse);
      pulse.value = 0;
    }
  }, [speaking, pulse]);

  const halo = useAnimatedStyle(() => ({
    opacity: speaking ? 0.7 * (1 - pulse.value) : 0,
    transform: [{ scale: 1 + pulse.value * 0.35 }],
  }));

  const face = user.photo ? (
    <Image source={user.photo} style={{ width: inner, height: inner, borderRadius: inner / 2 }} contentFit="cover" />
  ) : (
    <LinearGradient colors={user.tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.center, { width: inner, height: inner, borderRadius: inner / 2 }]}>
      <Text style={[styles.initials, { fontSize: inner * 0.38 }]}>{initials(user.name)}</Text>
    </LinearGradient>
  );

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, borderWidth: 2, borderColor: color.pink }, halo]} />
      {ring === 'none' ? (
        face
      ) : (
        <LinearGradient
          colors={ring === 'story' ? gradient.pulse : ['#3A3650', '#2A2740']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.center, { width: size, height: size, borderRadius: size / 2 }]}>
          <View style={[styles.center, { width: inner + 2, height: inner + 2, borderRadius: (inner + 2) / 2, backgroundColor: color.bg }]}>
            <View style={{ transform: [{ scale: (inner - 2) / inner }] }}>{face}</View>
          </View>
        </LinearGradient>
      )}
    </View>
  );
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  initials: { color: '#fff', fontFamily: font.display },
});
