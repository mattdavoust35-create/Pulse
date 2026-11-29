import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/feed/post-card';
import { VoicePlayer } from '@/components/feed/voice-player';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { Backdrop, Column } from '@/components/ui/screen';
import { useSheet } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/toast';
import type { Post } from '@/data/types';
import { fetchProfileByHandle, fetchProfileStats, fetchUserPosts, isFollowing, mediaUrl, setFlame, setFollow, toUser, vote } from '@/lib/api';
import { openConversation } from '@/lib/messages';
import { openSafetySheet } from '@/lib/safety';
import type { Profile } from '@/lib/session';
import { useSession } from '@/lib/session';
import { color, font, gradient, radius, type } from '@/theme/tokens';

/** Someone else's profile: voice bio, passions, follow button, their Pulses. */
export default function UserProfile() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const sheet = useSheet();
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  const [stats, setStats] = useState({ posts: 0, followers: 0, following: 0 });
  const [posts, setPosts] = useState<Post[]>([]);
  const [lit, setLit] = useState<Set<string>>(new Set());
  const [following, setFollowing] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const prof = await fetchProfileByHandle(handle);
      if (!alive) return;
      if (prof?.id === me) {
        router.replace('/profile');
        return;
      }
      setP(prof);
      if (!prof) return;
      const [s, f, r] = await Promise.all([fetchProfileStats(prof.id), isFollowing(me, prof.id), fetchUserPosts(prof.id, me)]);
      if (!alive) return;
      setStats(s);
      setFollowing(f);
      setPosts(r.posts);
      setLit(r.lit);
    })().catch(() => setP(null));
    return () => {
      alive = false;
    };
  }, [handle, me]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (p === undefined) return <Backdrop><ActivityIndicator color={color.orange} style={{ marginTop: 120 }} /></Backdrop>;
  if (p === null)
    return (
      <Backdrop>
        <View style={{ padding: 24, paddingTop: insets.top + 60, alignItems: 'center', gap: 12 }}>
          <Text style={type.h2}>Profil introuvable</Text>
          <Text style={type.small}>Ce compte n’existe pas, ou vous vous êtes bloqués.</Text>
          <Pressable onPress={back} style={styles.ghost}><Text style={styles.ghostText}>Retour</Text></Pressable>
        </View>
      </Backdrop>
    );

  const user = toUser(p);
  const tint = [p.tint[0] ?? '#FF7A1A', p.tint[1] ?? '#8B5CF6'] as const;

  const toggleFollow = async () => {
    tap();
    const on = !following;
    setFollowing(on);
    setStats((s) => ({ ...s, followers: s.followers + (on ? 1 : -1) }));
    try {
      await setFollow(me, p.id, on);
    } catch {
      setFollowing(!on);
      toast('Action impossible');
    }
  };

  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.banner, { height: 170 + insets.top }]}>
          <LinearGradient colors={[tint[0], tint[1], '#FF3D8B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(7,8,15,0)', color.bg]} start={{ x: 0.5, y: 0.3 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
        </View>
        <View style={[styles.topBar, { top: insets.top + 8 }]}>
          <Pressable accessibilityLabel="Retour" onPress={back} style={styles.round}><Icon.Share size={20} /></Pressable>
          <Pressable accessibilityLabel="Signaler ou bloquer" onPress={() => openSafetySheet(sheet, toast, me, { id: p.id, name: p.name }, { profileId: p.id }, back)} style={[styles.round, { transform: [] }]}>
            <Icon.More size={20} />
          </Pressable>
        </View>
        <Column>
          <View style={styles.body}>
            <View style={styles.idRow}>
              <Avatar user={user} size={96} ring="story" />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {following ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={async () => {
                      try {
                        const cid = await openConversation(p.id);
                        router.push({ pathname: '/chat/[id]', params: { id: cid } });
                      } catch (e) {
                        toast((e as { message?: string }).message ?? 'Conversation impossible');
                      }
                    }}
                    style={[styles.follow, styles.following]}>
                    <Text style={styles.followText}>Message</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={toggleFollow} accessibilityRole="button" style={[styles.follow, following && styles.following]}>
                  {!following ? <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} /> : null}
                  <Text style={styles.followText}>{following ? 'Abonné' : 'S’abonner'}</Text>
                </Pressable>
              </View>
            </View>
            <Text style={[type.title, { marginTop: 12 }]}>{p.name}</Text>
            <Text style={type.small}>@{p.handle}</Text>
            {p.mood ? <View style={styles.mood}><Text style={styles.moodText}>En ce moment : {p.mood}</Text></View> : null}
            {p.bio ? <Text style={[type.body, { marginTop: 10 }]}>{p.bio}</Text> : null}
            <View style={styles.stats}>
              <Stat n={stats.posts} label="Pulses" />
              <Stat n={stats.followers} label="Abonnés" />
              <Stat n={stats.following} label="Abonnements" />
            </View>
            {p.voice_bio_path ? (
              <>
                <Text style={styles.section}>Sa voix</Text>
                <VoicePlayer track={{ id: 'bio-' + p.id, voice: { src: { uri: mediaUrl(p.voice_bio_path) }, duration: p.voice_bio_duration ?? 0, peaks: p.voice_bio_peaks ?? [] }, author: user, title: `Bio vocale de ${p.name}` }} />
              </>
            ) : null}
            {p.passions.length ? (
              <>
                <Text style={styles.section}>Passions</Text>
                <View style={styles.chips}>
                  {p.passions.map((x) => <View key={x} style={styles.chip}><Text style={styles.chipText}>{x}</Text></View>)}
                </View>
              </>
            ) : null}
            <Text style={styles.section}>Ses Pulses</Text>
            {posts.length ? (
              posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  lit={lit.has(post.id)}
                  onFlame={async (on) => {
                    setLit((s) => { const n = new Set(s); if (on) n.add(post.id); else n.delete(post.id); return n; });
                    try { await setFlame(post.id, me, on); } catch { toast('La flamme n’est pas passée'); }
                  }}
                  onVote={async (i) => {
                    setPosts((ps) => ps.map((x) => (x.id === post.id && x.poll && x.poll.myVote == null ? { ...x, poll: { ...x.poll, myVote: i, options: x.poll.options.map((o, j) => (j === i ? { ...o, votes: o.votes + 1 } : o)) } } : x)));
                    try { await vote(me, post.id, i); } catch { toast('Vote impossible'); }
                  }}
                  onMore={() => openSafetySheet(sheet, toast, me, { id: p.id, name: p.name }, { postId: post.id }, back)}
                />
              ))
            ) : (
              <Text style={type.small}>Pas encore de Pulse.</Text>
            )}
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
  topBar: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', zIndex: 2 },
  round: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(7,8,15,0.5)', transform: [{ scaleX: -1 }] },
  body: { paddingHorizontal: 16, paddingTop: 110 },
  idRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  follow: { height: 42, paddingHorizontal: 22, borderRadius: radius.pill, overflow: 'hidden', justifyContent: 'center', marginBottom: 6 },
  following: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: 'rgba(7,8,15,0.6)' },
  followText: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  mood: { alignSelf: 'flex-start', marginTop: 10, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.06)' },
  moodText: { fontFamily: font.bodyMedium, fontSize: 13, color: color.textSoft },
  stats: { flexDirection: 'row', marginTop: 18, paddingVertical: 12, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.04)' },
  statN: { fontFamily: font.display, fontSize: 20, color: color.text },
  section: { fontFamily: font.display, fontSize: 16, color: color.text, marginTop: 24, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 34, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,140,90,0.45)', backgroundColor: 'rgba(255,122,26,0.08)' },
  chipText: { fontFamily: font.bodySemi, fontSize: 13, color: color.text },
  ghost: { height: 44, paddingHorizontal: 20, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  ghostText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
});
