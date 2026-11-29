import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { VoicePlayer } from '@/components/feed/voice-player';
import { Avatar } from '@/components/ui/avatar';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { Backdrop, Column } from '@/components/ui/screen';
import { extraVoices } from '@/data/mock';
import { toUser } from '@/lib/api';
import { useSession } from '@/lib/session';
import { color, font, gradient, radius, TAB_BAR_SPACE, type } from '@/theme/tokens';

const PASSIONS = ['Course à pied', 'Photo', 'Montagne', 'Cuisine'];
const BADGES = [
  { label: 'Entraide', icon: 'Heart', tint: gradient.cool },
  { label: '7 jours de course', icon: 'Flame', tint: gradient.warm },
  { label: 'Voix du mois', icon: 'Mic', tint: ['#8B5CF6', '#5B8CFF'] as const },
] as const;

/** Living profile preview: voice bio, mood, passions, level and badges (sample person). */
export default function Profile() {
  const insets = useSafeAreaInsets();
  const { profile, signOut } = useSession();
  if (!profile) return null;
  const me = { ...toUser(profile), city: undefined as string | undefined };
  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={[styles.banner, { height: 170 + insets.top }]}>
          <LinearGradient colors={gradient.pulse} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(7,8,15,0)', color.bg]} start={{ x: 0.5, y: 0.3 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
        </View>
        <Column>
          <View style={styles.body}>
            <View style={styles.idRow}>
              <Avatar user={me} size={96} ring="story" />
              <View style={styles.level}>
                <Text style={styles.levelN}>Niv. 12</Text>
              </View>
            </View>
            <Text style={[type.title, { marginTop: 12 }]}>{me.name}</Text>
            <View style={styles.meta}>
              <Text style={type.small}>@{me.handle}</Text>

            </View>
            <View style={styles.mood}>
              <Text style={styles.moodText}>{profile.mood ? `Humeur : ${profile.mood}` : profile.bio || 'Ajoute ta bio et ton humeur bientôt (phase 3)'}</Text>
            </View>

            <Text style={styles.section}>Ma voix</Text>
            <VoicePlayer track={{ id: 'bio-eva', voice: extraVoices.bio, author: me, title: 'Bio vocale (exemple)' }} />

            <Text style={styles.section}>Passions</Text>
            <View style={styles.chips}>
              {PASSIONS.map((p) => (
                <View key={p} style={styles.chip}>
                  <Text style={styles.chipText}>{p}</Text>
                </View>
              ))}
            </View>

            <Text style={styles.section}>Progression</Text>
            <Glass style={{ padding: 16 }}>
              <View style={styles.xpRow}>
                <Text style={type.name}>Niveau 12</Text>
                <Text style={type.small}>1 840 / 2 400 XP</Text>
              </View>
              <View style={styles.xp}>
                <LinearGradient colors={gradient.pulse} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ width: '77%', height: '100%', borderRadius: 4 }} />
              </View>
              <Text style={[type.tiny, { marginTop: 8 }]}>L’XP vient surtout de l’entraide et des défis, pas du temps passé.</Text>
            </Glass>

            <View style={styles.badges}>
              {BADGES.map((b) => {
                const I = Icon[b.icon];
                return (
                  <View key={b.label} style={styles.badge}>
                    <LinearGradient colors={b.tint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.badgeIcon}>
                      <I size={22} filled={b.icon !== 'Mic'} />
                    </LinearGradient>
                    <Text style={styles.badgeText}>{b.label}</Text>
                  </View>
                );
              })}
            </View>
            <Text style={styles.note}>Bio vocale, passions, niveau et badges sont encore des exemples : ils deviennent les tiens en phase 3.</Text>
            <Pressable onPress={signOut} style={styles.out} accessibilityRole="button">
              <Text style={styles.outText}>Se déconnecter</Text>
            </Pressable>
          </View>
        </Column>
      </ScrollView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0.85 },
  body: { paddingHorizontal: 16, paddingTop: 110 },
  idRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  level: { height: 30, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(7,8,15,0.7)', borderWidth: 1, borderColor: 'rgba(255,178,63,0.6)', justifyContent: 'center', marginBottom: 6 },
  levelN: { fontFamily: font.display, fontSize: 13, color: color.amber },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  mood: { alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.06)' },
  moodText: { fontFamily: font.bodyMedium, fontSize: 13, color: color.textSoft },
  section: { fontFamily: font.display, fontSize: 16, color: color.text, marginTop: 24, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 34, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,140,90,0.45)', backgroundColor: 'rgba(255,122,26,0.08)' },
  chipText: { fontFamily: font.bodySemi, fontSize: 13, color: color.text },
  xpRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  xp: { height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.08)', marginTop: 10, overflow: 'hidden' },
  badges: { flexDirection: 'row', gap: 10, marginTop: 16 },
  badge: { flex: 1, alignItems: 'center', gap: 8 },
  badgeIcon: { width: 56, height: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '45deg' }] },
  badgeText: { fontFamily: font.bodySemi, fontSize: 12, color: color.textSoft, textAlign: 'center' },
  out: { alignSelf: 'center', marginTop: 16, height: 44, paddingHorizontal: 20, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  outText: { fontFamily: font.bodySemi, fontSize: 14, color: color.textSoft },
  note: { color: color.textMute, fontFamily: font.body, fontSize: 12, textAlign: 'center', marginTop: 20 },
});
