import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { color, radius } from '@/theme/tokens';

type Props = { children?: ReactNode; style?: StyleProp<ViewStyle>; intensity?: number; strong?: boolean; glow?: boolean };

/**
 * Frosted-glass surface. A real blur where the platform does it well (iOS, web),
 * a tinted translucent fill elsewhere, plus a thin light edge on top.
 */
export function Glass({ children, style, intensity = 28, strong, glow }: Props) {
  const fill = strong ? color.glassStrong : color.glass;
  return (
    <View style={[styles.wrap, glow && styles.glow, style]}>
      {Platform.OS === 'android' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: strong ? 'rgba(22,20,38,0.92)' : 'rgba(18,17,30,0.86)' }]} />
      ) : (
        <BlurView tint="dark" intensity={intensity} style={StyleSheet.absoluteFill} />
      )}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
      {strong ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(14,12,26,0.55)' }]} /> : null}
      <LinearGradient
        colors={['rgba(255,255,255,0.10)', 'rgba(255,255,255,0)']}
        style={[StyleSheet.absoluteFill, { height: 60 }]}
        pointerEvents="none"
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: 'hidden',
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: color.glassBorder,
  },
  glow: {
    borderColor: 'rgba(255,122,26,0.35)',
  },
});
