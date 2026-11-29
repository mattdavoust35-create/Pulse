import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import type { Challenge } from '@/lib/communities';
import { color, font, gradient, radius, type } from '@/theme/tokens';

/** A community challenge. Progress counts the days you did it; missing a day costs nothing. */
export function ChallengeCard({ c, onJoin, onCheck }: { c: Challenge; onJoin: (on: boolean) => void; onCheck: (on: boolean) => void }) {
  const pct = Math.min(1, c.done / c.days);
  return (
    <View style={styles.card}>
      <LinearGradient colors={[c.colors[0] + '55', c.colors[1] + '33']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{c.title}</Text>
          {c.description ? <Text style={type.small}>{c.description}</Text> : null}
          {c.communityName ? (
            <Pressable onPress={() => c.communitySlug && router.push({ pathname: '/c/[slug]', params: { slug: c.communitySlug } })}>
              <Text style={styles.comm}>{c.communityName}</Text>
            </Pressable>
          ) : null}
        </View>
        <LinearGradient colors={c.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badge}>
          <Icon.Flame size={20} filled />
        </LinearGradient>
      </View>
      {c.joined ? (
        <View style={styles.progressRow}>
          <View style={styles.track}>
            <LinearGradient colors={gradient.pulse} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: `${pct * 100}%`, height: '100%', borderRadius: 3 }} />
          </View>
          <Text style={type.small}>
            {c.done} / {c.days} jours
          </Text>
        </View>
      ) : null}
      <View style={styles.bottom}>
        <View style={styles.faces}>
          {c.faces.map((f, i) => (
            <View key={f.id} style={{ marginLeft: i ? -8 : 0 }}>
              <Avatar user={f} size={26} />
            </View>
          ))}
          <Text style={type.tiny}>
            {c.participants} participant{c.participants > 1 ? 's' : ''}
          </Text>
        </View>
        {!c.joined ? (
          <Pressable onPress={() => onJoin(true)} style={styles.btn} accessibilityRole="button">
            <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            <Text style={styles.btnText}>Rejoindre</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => onCheck(!c.doneToday)} style={[styles.btn, c.doneToday && styles.done]} accessibilityRole="button">
            {!c.doneToday ? <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} /> : null}
            {c.doneToday ? <Icon.Check size={16} /> : null}
            <Text style={styles.btnText}>{c.doneToday ? 'Fait aujourd’hui' : 'Je l’ai fait aujourd’hui'}</Text>
          </Pressable>
        )}
      </View>
      {c.joined ? (
        <Pressable onPress={() => onJoin(false)} hitSlop={6} style={{ alignSelf: 'flex-start', marginTop: 8 }}>
          <Text style={type.tiny}>Quitter le défi</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden', padding: 16, marginBottom: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: '#140F24' },
  top: { flexDirection: 'row', gap: 12 },
  title: { fontFamily: font.display, fontSize: 19, color: color.text, letterSpacing: -0.3 },
  comm: { fontFamily: font.bodySemi, fontSize: 12, color: color.amber, marginTop: 6 },
  badge: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  track: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, gap: 8 },
  faces: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  btn: { height: 38, paddingHorizontal: 16, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 6 },
  done: { backgroundColor: 'rgba(61,220,151,0.25)' },
  btnText: { fontFamily: font.bodySemi, fontSize: 13, color: '#fff' },
});
