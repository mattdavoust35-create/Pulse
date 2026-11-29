import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChallengeCard } from '@/components/discover/challenge-card';
import { PostCard } from '@/components/feed/post-card';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { Backdrop, Column } from '@/components/ui/screen';
import { useSheet } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/toast';
import type { Post } from '@/data/types';
import { fetchCommunityPosts, setFlame, vote } from '@/lib/api';
import { checkIn, fetchCommunity, joinCommunity, leaveCommunity, listChallenges, setChallenge, type Challenge, type Community } from '@/lib/communities';
import { openSafetySheet } from '@/lib/safety';
import { useSession } from '@/lib/session';
import { color, font, gradient, radius, type } from '@/theme/tokens';

/** A community: its own feed, challenges, members count, join / leave, invite code. */
export default function CommunityScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const sheet = useSheet();
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const [c, setC] = useState<Community | null | undefined>(undefined);
  const [code, setCode] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [lit, setLit] = useState<Set<string>>(new Set());
  const [challenges, setChallenges] = useState<Challenge[]>([]);

  const load = useCallback(() => {
    (async () => {
      const r = await fetchCommunity(slug, me);
      setC(r?.community ?? null);
      setCode(r?.code ?? null);
      if (!r) return;
      const [p, ch] = await Promise.all([fetchCommunityPosts(r.community.id, me), listChallenges(me, r.community.id)]);
      setPosts(p.posts);
      setLit(p.lit);
      setChallenges(ch);
    })().catch(() => setC(null));
  }, [slug, me]);
  useFocusEffect(load);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/discover'));
  if (c === undefined) return <Backdrop><ActivityIndicator color={color.orange} style={{ marginTop: 120 }} /></Backdrop>;
  if (c === null)
    return (
      <Backdrop>
        <View style={{ padding: 24, paddingTop: insets.top + 60, alignItems: 'center', gap: 12 }}>
          <Text style={type.h2}>Communauté introuvable</Text>
          <Text style={[type.small, { textAlign: 'center' }]}>Elle n’existe pas, ou elle est privée et il te faut son code.</Text>
          <Pressable onPress={back} style={styles.ghost}><Text style={styles.ghostText}>Retour</Text></Pressable>
        </View>
      </Backdrop>
    );

  const toggle = async () => {
    tap();
    try {
      if (c.joined) await leaveCommunity(me, c.id);
      else await joinCommunity(me, c.id);
      load();
    } catch {
      toast(c.role === 'owner' ? 'Le créateur ne peut pas quitter sa communauté' : 'Action impossible');
    }
  };

  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }} showsVerticalScrollIndicator={false}>
        <View style={[styles.banner, { paddingTop: insets.top + 64 }]}>
          <LinearGradient colors={c.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(7,8,15,0.1)', color.bg]} style={StyleSheet.absoluteFill} />
          <Column>
            <View style={{ paddingHorizontal: 16 }}>
              <Text style={styles.name}>{c.name}</Text>
              <Text style={styles.meta}>{c.members} membre{c.members > 1 ? 's' : ''}{c.isPrivate ? ' · communauté privée' : ''}</Text>
              {c.description ? <Text style={[type.body, { marginTop: 8 }]}>{c.description}</Text> : null}
              <View style={styles.actions}>
                <Pressable onPress={toggle} style={[styles.btn, c.joined && styles.btnGhost]} accessibilityRole="button">
                  {!c.joined ? <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} /> : null}
                  <Text style={styles.btnText}>{c.joined ? (c.role === 'owner' ? 'Créateur' : 'Membre ✓') : 'Rejoindre'}</Text>
                </Pressable>
                {c.joined ? (
                  <Pressable onPress={() => router.push({ pathname: '/compose', params: { community: c.slug } })} style={[styles.btn, styles.btnGhost]} accessibilityRole="button">
                    <Icon.Plus size={16} />
                    <Text style={styles.btnText}>Publier ici</Text>
                  </Pressable>
                ) : null}
              </View>
              {code && (c.isPrivate || c.role === 'owner') ? <Text style={[type.small, { marginTop: 10 }]}>Code d’invitation : <Text style={{ color: color.amber, fontFamily: font.bodySemi }}>{code}</Text></Text> : null}
            </View>
          </Column>
        </View>
        <Pressable onPress={back} style={[styles.back, { top: insets.top + 8 }]} accessibilityLabel="Retour">
          <Icon.Share size={20} />
        </Pressable>
        <Column>
          <View style={{ paddingHorizontal: 16 }}>
            {challenges.length ? <Text style={styles.section}>Défis</Text> : null}
            {challenges.map((ch) => (
              <ChallengeCard
                key={ch.id}
                c={ch}
                onJoin={async (on) => { await setChallenge(me, ch.id, on).catch(() => toast('Action impossible')); load(); }}
                onCheck={async (on) => { await checkIn(me, ch.id, on).catch(() => toast('Action impossible')); load(); }}
              />
            ))}
            <Text style={styles.section}>Le fil de {c.name}</Text>
            {posts.length ? (
              posts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  lit={lit.has(p.id)}
                  mine={p.authorId === me}
                  onFlame={async (on) => {
                    setLit((s) => { const n = new Set(s); if (on) n.add(p.id); else n.delete(p.id); return n; });
                    try { await setFlame(p.id, me, on); } catch { toast('La flamme n’est pas passée'); }
                  }}
                  onVote={async (i) => {
                    setPosts((ps) => ps.map((x) => (x.id === p.id && x.poll && x.poll.myVote == null ? { ...x, poll: { ...x.poll, myVote: i, options: x.poll.options.map((o, j) => (j === i ? { ...o, votes: o.votes + 1 } : o)) } } : x)));
                    try { await vote(me, p.id, i); } catch { toast('Vote impossible'); }
                  }}
                  onMore={p.authorId && p.authorId !== me ? () => openSafetySheet(sheet, toast, me, { id: p.authorId!, name: p.author.name }, { postId: p.id }, load) : undefined}
                />
              ))
            ) : (
              <Text style={type.small}>{c.joined ? 'Personne n’a encore publié ici. Lance la première discussion.' : 'Rejoins la communauté pour y publier.'}</Text>
            )}
          </View>
        </Column>
      </ScrollView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  banner: { paddingBottom: 18 },
  back: { position: 'absolute', left: 16, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(7,8,15,0.5)', transform: [{ scaleX: -1 }] },
  name: { fontFamily: font.display, fontSize: 32, color: '#fff', letterSpacing: -0.8 },
  meta: { fontFamily: font.bodyMedium, fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 14 },
  btn: { height: 42, paddingHorizontal: 18, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: 6 },
  btnGhost: { backgroundColor: 'rgba(7,8,15,0.55)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)' },
  btnText: { fontFamily: font.bodySemi, fontSize: 14, color: '#fff' },
  section: { fontFamily: font.display, fontSize: 17, color: color.text, marginTop: 22, marginBottom: 10 },
  ghost: { height: 44, paddingHorizontal: 20, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  ghostText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
});
