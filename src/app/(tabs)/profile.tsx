import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/feed/post-card';
import { VoicePlayer } from '@/components/feed/voice-player';
import { Avatar } from '@/components/ui/avatar';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { Backdrop, Column } from '@/components/ui/screen';
import { useToast } from '@/components/ui/toast';
import type { Post } from '@/data/types';
import { fetchProfileStats, fetchUserPosts, mediaUrl, setFlame, toUser } from '@/lib/api';
import { shareInvite } from '@/lib/invite';
import { useSession } from '@/lib/session';
import { color, font, gradient, radius, TAB_BAR_SPACE, type } from '@/theme/tokens';

/** Your real profile: photo, mood, bio, voice bio, passions, counts, invite card and your posts. */
export default function Profile() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { profile, session } = useSession();
  const [stats, setStats] = useState({ posts: 0, followers: 0, following: 0 });
  const [posts, setPosts] = useState<Post[]>([]);
  const [lit, setLit] = useState<Set<string>>(new Set());
  const me = session?.user.id ?? '';

  useFocusEffect(
    useCallback(() => {
      if (!me) return;
      fetchProfileStats(me).then(setStats).catch(() => {});
      fetchUserPosts(me, me).then((r) => { setPosts(r.posts); setLit(r.lit); }).catch(() => {});
    }, [me]),
  );

  if (!profile) return null;
  const user = toUser(profile);
  const tint = [profile.tint[0] ?? '#FF7A1A', profile.tint[1] ?? '#8B5CF6'] as const;

  const invite = async () => {
    const r = await shareInvite(profile.handle, profile.name);
    if (r === 'copied') toast('Lien copié : colle-le à tes potes');
    if (r === 'failed') toast('Partage impossible ici');
  };

  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={[styles.banner, { height: 170 + insets.top }]}>
          <LinearGradient colors={[tint[0], tint[1], '#FF3D8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(7,8,15,0)', color.bg]} start={{ x: 0.5, y: 0.3 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
        </View>
        <Column>
          <View style={styles.body}>
            <View style={styles.idRow}>
              <Avatar user={user} size={96} ring="story" />
              <Pressable onPress={() => router.push('/profile-edit')} style={styles.edit} accessibilityRole="button">
                <Text style={styles.editText}>Modifier mon profil</Text>
              </Pressable>
            </View>
            <Text style={[type.title, { marginTop: 12 }]}>{profile.name}</Text>
            <Text style={type.small}>@{profile.handle}</Text>
            {profile.mood ? (
              <View style={styles.mood}>
                <Text style={styles.moodText}>En ce moment : {profile.mood}</Text>
              </View>
            ) : null}
            {profile.bio ? <Text style={[type.body, { marginTop: 10 }]}>{profile.bio}</Text> : null}

            <View style={styles.stats}>
              <Stat n={stats.posts} label="Pulses" />
              <Stat n={stats.followers} label="Abonnés" />
              <Stat n={stats.following} label="Abonnements" />
            </View>

            <Glass glow style={styles.invite}>
              <LinearGradient colors={['rgba(255,178,63,0.16)', 'rgba(139,92,246,0.16)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              <Text style={type.h2}>Fais venir tes potes</Text>
              <Text style={[type.small, { marginTop: 4 }]}>Ils reçoivent ton lien, créent leur compte, et vous vous suivez direct.</Text>
              <Pressable onPress={invite} style={styles.inviteBtn} accessibilityRole="button">
                <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                <Icon.Share size={18} />
                <Text style={styles.inviteText}>Inviter des potes</Text>
              </Pressable>
            </Glass>

            <Text style={styles.section}>Ma voix</Text>
            {profile.voice_bio_path ? (
              <VoicePlayer track={{ id: 'bio-' + profile.id, voice: { src: { uri: mediaUrl(profile.voice_bio_path) }, duration: profile.voice_bio_duration ?? 0, peaks: profile.voice_bio_peaks ?? [] }, author: user, title: `Bio vocale de ${profile.name}` }} />
            ) : (
              <Pressable onPress={() => router.push('/profile-edit')} style={styles.empty}>
                <Icon.Mic size={20} color={color.amber} />
                <Text style={styles.emptyText}>Enregistre ta bio vocale : 20 secondes pour dire qui tu es</Text>
              </Pressable>
            )}

            <Text style={styles.section}>Passions</Text>
            {profile.passions.length ? (
              <View style={styles.chips}>
                {profile.passions.map((p) => (
                  <View key={p} style={styles.chip}>
                    <Text style={styles.chipText}>{p}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Pressable onPress={() => router.push('/profile-edit')} style={styles.empty}>
                <Icon.Heart size={20} color={color.pink} />
                <Text style={styles.emptyText}>Choisis tes passions pour trouver des gens comme toi</Text>
              </Pressable>
            )}

            <Text style={styles.section}>Niveaux et badges</Text>
            <Glass style={{ padding: 16, gap: 6 }}>
              <Text style={type.name}>Bientôt : tu gagneras de l’XP en faisant vivre la commu</Text>
              <Text style={type.small}>Répondre en vocal, aider quelqu’un, finir un défi. Jamais pour le temps passé, et rien ne se perd si tu fais une pause.</Text>
            </Glass>

            <Text style={styles.section}>Mes Pulses</Text>
            {posts.length ? (
              posts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  lit={lit.has(p.id)}
                  mine
                  onFlame={async (on) => {
                    setLit((s) => { const n = new Set(s); if (on) n.add(p.id); else n.delete(p.id); return n; });
                    try { await setFlame(p.id, me, on); } catch { toast('La flamme n’est pas passée'); }
                  }}
                />
              ))
            ) : (
              <Pressable onPress={() => router.push('/compose')} style={styles.empty}>
                <Icon.Plus size={20} color={color.amber} />
                <Text style={styles.emptyText}>Ton premier Pulse t’attend</Text>
              </Pressable>
            )}

            <Pressable onPress={() => router.push('/settings')} style={styles.out} accessibilityRole="button">
              <Text style={styles.outText}>Réglages, confidentialité et compte</Text>
            </Pressable>
          </View>
        </Column>
      </ScrollView>
    </Backdrop>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={styles.statN}>{n}</Text>
      <Text style={type.tiny}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', left: 0, right: 0, top: 0, opacity: 0.85 },
  body: { paddingHorizontal: 16, paddingTop: 110 },
  idRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  edit: { height: 40, paddingHorizontal: 16, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: 'rgba(7,8,15,0.6)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', marginBottom: 6 },
  editText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
  mood: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.06)' },
  moodText: { fontFamily: font.bodyMedium, fontSize: 13, color: color.textSoft },
  stats: { flexDirection: 'row', marginTop: 18, paddingVertical: 12, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.04)' },
  statN: { fontFamily: font.display, fontSize: 20, color: color.text },
  invite: { padding: 16, marginTop: 18 },
  inviteBtn: { marginTop: 14, height: 46, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  inviteText: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  section: { fontFamily: font.display, fontSize: 16, color: color.text, marginTop: 24, marginBottom: 10 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.18)' },
  emptyText: { flex: 1, fontFamily: font.bodyMedium, fontSize: 14, color: color.textSoft },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 34, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,140,90,0.45)', backgroundColor: 'rgba(255,122,26,0.08)' },
  chipText: { fontFamily: font.bodySemi, fontSize: 13, color: color.text },
  out: { alignSelf: 'center', marginTop: 24, height: 44, paddingHorizontal: 20, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  outText: { fontFamily: font.bodySemi, fontSize: 14, color: color.textSoft },
});
