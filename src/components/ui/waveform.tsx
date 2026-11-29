import { LinearGradient } from 'expo-linear-gradient';
import { memo, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';

import { gradient } from '@/theme/tokens';

type Props = {
  peaks: number[]; // 0..1, measured from the real audio file
  progress: number; // 0..1
  active?: boolean; // playing: bars near the playhead breathe
  height?: number;
  bars?: number;
  idleColor?: string;
};

/**
 * Sound wave drawn from the clip's real peaks. The played part is painted with the
 * Pulse gradient (masked by the bars), the rest stays muted.
 */
export const Waveform = memo(function Waveform({ peaks, progress, active, height = 32, bars = 40, idleColor = 'rgba(255,255,255,0.28)' }: Props) {
  const [w, setW] = useState(0);
  const values = resample(peaks, bars);
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);
  const head = Math.floor(progress * bars);

  return (
    <View style={{ flex: 1, height, justifyContent: 'center' }} onLayout={onLayout}>
      <View style={styles.row}>
        {values.map((v, i) => (
          <Bar key={i} v={v} height={height} played={i < head} live={!!active && Math.abs(i - head) < 3} idleColor={idleColor} index={i} total={bars} width={w} />
        ))}
      </View>
    </View>
  );
});

function Bar({ v, height, played, live, idleColor, index, total, width }: { v: number; height: number; played: boolean; live: boolean; idleColor: string; index: number; total: number; width: number }) {
  const s = useSharedValue(1);
  useEffect(() => {
    s.value = live ? withRepeat(withSequence(withTiming(1.35, { duration: 160 }), withTiming(0.85, { duration: 180 })), -1, true) : withTiming(1, { duration: 150 });
  }, [live, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scaleY: s.value }] }));
  const h = Math.max(3, v * height);
  return (
    <Animated.View style={[styles.bar, { height: h, backgroundColor: played ? undefined : idleColor }, st]}>
      {played && width > 0 ? (
        // one continuous gradient across the whole wave, offset per bar
        <LinearGradient
          colors={gradient.pulse}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', top: 0, bottom: 0, width, left: -(index / total) * width }}
        />
      ) : null}
    </Animated.View>
  );
}

function resample(src: number[], n: number) {
  if (!src.length) return Array.from({ length: n }, () => 0.3);
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i * src.length) / n);
    const b = Math.max(a + 1, Math.floor(((i + 1) * src.length) / n));
    let m = 0;
    for (let k = a; k < b && k < src.length; k++) m = Math.max(m, src[k]);
    return m;
  });
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { width: 3, borderRadius: 2, overflow: 'hidden' },
});
