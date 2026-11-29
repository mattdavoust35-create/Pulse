import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { fmt, usePlayer } from '@/audio/player';
import { Avatar } from '@/components/ui/avatar';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { color, font, gradient } from '@/theme/tokens';

/** Floating "now playing" bar. Stays above the tabs, so audio keeps going across screens. */
export function MiniPlayer() {
  const p = usePlayer();
  if (!p.track) return null;
  const f = p.duration ? p.position / p.duration : 0;
  return (
    <Animated.View entering={FadeInDown.duration(220)} exiting={FadeOutDown.duration(160)} style={styles.wrap}>
      <Glass strong intensity={40} style={styles.card}>
        <View style={styles.row}>
          <Avatar user={p.track.author} size={36} speaking={p.playing} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title} numberOfLines={1}>
              {p.track.title}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {p.queueLabel ? `${p.queueLabel} · ` : ''}
              {p.track.author.name} · {fmt(p.position)} / {fmt(p.duration)}
            </Text>
          </View>
          <Pressable
            accessibilityLabel={p.playing ? 'Pause' : 'Lecture'}
            onPress={() => {
              tap();
              p.toggle(p.track!);
            }}
            style={styles.btn}>
            <LinearGradient colors={gradient.warm} style={StyleSheet.absoluteFill} />
            {p.playing ? <Icon.Pause size={16} /> : <Icon.Play size={16} />}
          </Pressable>
          <Pressable accessibilityLabel={`Vitesse ${p.rate}x`} onPress={p.cycleRate} style={styles.rate}>
            <Text style={styles.rateText}>{p.rate === 1 ? '1×' : p.rate === 1.5 ? '1,5×' : '2×'}</Text>
          </Pressable>
          {p.queueLeft ? (
            <Pressable accessibilityLabel="Vocal suivant" onPress={p.next} style={styles.close}>
              <Icon.Play size={16} color={color.text} />
            </Pressable>
          ) : null}
          <Pressable accessibilityLabel="Fermer le lecteur" onPress={p.stop} hitSlop={8} style={styles.close}>
            <Icon.Close size={18} color={color.textSoft} />
          </Pressable>
        </View>
        <View style={styles.track}>
          <View style={{ width: `${f * 100}%`, height: '100%', overflow: 'hidden', borderRadius: 2 }}>
            <LinearGradient colors={gradient.pulse} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          </View>
        </View>
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', maxWidth: 520, marginBottom: 8 },
  card: { borderRadius: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingVertical: 9 },
  title: { fontFamily: font.bodySemi, fontSize: 13.5, color: color.text },
  sub: { fontFamily: font.bodyMedium, fontSize: 12, color: color.textMute, fontVariant: ['tabular-nums'] },
  btn: { width: 36, height: 36, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  rate: { height: 30, minWidth: 38, paddingHorizontal: 6, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  rateText: { fontFamily: font.bodySemi, fontSize: 12, color: color.text },
  close: { width: 32, height: 36, alignItems: 'center', justifyContent: 'center' },
  track: { height: 3, backgroundColor: 'rgba(255,255,255,0.08)', marginHorizontal: 14, marginBottom: 6, borderRadius: 2 },
});
