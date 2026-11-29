import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { radius, space } from '@/theme/tokens';
import { Glass } from './glass';

/** Shimmering placeholder block. The sweep is tinted with the brand warm light, not grey. */
export function Bone({ w, h, r = 8, style }: { w: DimensionValue; h: number; r?: number; style?: object }) {
  const x = useSharedValue(-1);
  useEffect(() => {
    x.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1, false);
  }, [x]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: `${x.value * 120}%` as unknown as number }] }));
  return (
    <View style={[{ width: w, height: h, borderRadius: r, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, sweep]}>
        <LinearGradient
          colors={['rgba(255,255,255,0)', 'rgba(255,170,120,0.10)', 'rgba(190,150,255,0.10)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

/** Skeleton shaped like a post card: avatar, name, text lines, media, voice bar. */
export function PostSkeleton({ media = true }: { media?: boolean }) {
  return (
    <Glass style={styles.card}>
      <View style={styles.row}>
        <Bone w={44} h={44} r={22} />
        <View style={{ flex: 1, gap: 7 }}>
          <Bone w="42%" h={12} />
          <Bone w="28%" h={10} />
        </View>
      </View>
      <Bone w="88%" h={12} style={{ marginTop: space.lg }} />
      <Bone w="64%" h={12} style={{ marginTop: 8 }} />
      {media ? <Bone w="100%" h={200} r={radius.md} style={{ marginTop: space.md }} /> : null}
      <Bone w="100%" h={44} r={radius.pill} style={{ marginTop: space.md }} />
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.lg, marginBottom: space.lg },
  row: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
});
