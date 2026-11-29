import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/feed/post-card';
import { QuestionCard } from '@/components/feed/question-card';
import { usePlayer } from '@/audio/player';
import { Stories } from '@/components/feed/stories';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { Wordmark } from '@/components/ui/logo';
import { Pills } from '@/components/ui/pills';
import { Backdrop, Column } from '@/components/ui/screen';
import { PostSkeleton } from '@/components/ui/skeleton';
import { useSheet } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/toast';
import { posts as samples, stories } from '@/data/mock';
import type { FeedKey, Post } from '@/data/types';
import { deletePost, fetchFeed, PAGE, setFlame, vote } from '@/lib/api';
import { useNotifications } from '@/lib/notifications';
import { openSafetySheet } from '@/lib/safety';
import { useSession } from '@/lib/session';
import { color, font, radius, TAB_BAR_SPACE, type } from '@/theme/tokens';

const FEEDS: { key: FeedKey; label: string }[] = [
  { key: 'foryou', label: 'Pour toi' },
  { key: 'following', label: 'Abonnements' },
  { key: 'nearby', label: 'À proximité' },
  { key: 'passions', label: 'Mes passions' },
];

type Row = { kind: 'post'; post: Post } | { kind: 'samples' } | { kind: 'empty' };

export default function Home() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const sheet = useSheet();
  const { unread } = useNotifications();
  const { playQueue } = usePlayer();
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const [feed, setFeed] = useState<FeedKey>('foryou');
  const [real, setReal] = useState<Post[] | null>(null);
  const [lit, setLit] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [more, setMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await fetchFeed(feed === 'nearby' ? 'foryou' : feed, me);
      setReal(r.posts);
      setLit(r.lit);
      setMore(r.posts.length === PAGE);
      setError(null);
    } catch (e) {
      setError((e as { message?: string }).message ?? 'Erreur réseau');
      setReal([]);
    }
  }, [feed, me]);

  // reload when the tab comes back into view (e.g. after publishing)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const changeFeed = (k: FeedKey) => {
    setReal(null);
    setFeed(k);
  };

  const flame = useCallback(
    async (id: string, on: boolean) => {
      setLit((s) => {
        const n = new Set(s);
        if (on) n.add(id);
        else n.delete(id);
        return n;
      });
      try {
        await setFlame(id, me, on);
      } catch {
        toast('La flamme n’est pas passée, réessaie');
      }
    },
    [me, toast],
  );

  const remove = useCallback(
    (id: string) => {
      const doIt = async () => {
        try {
          await deletePost(id);
          setReal((r) => (r ?? []).filter((p) => p.id !== id));
          toast('Publication supprimée');
        } catch {
          toast('Suppression impossible');
        }
      };
      if (Platform.OS === 'web') {
        if (window.confirm('Supprimer ce Pulse ?')) doIt();
      } else Alert.alert('Supprimer ce Pulse ?', 'Il disparaît pour tout le monde.', [{ text: 'Annuler', style: 'cancel' }, { text: 'Supprimer', style: 'destructive', onPress: doIt }]);
    },
    [toast],
  );

  const loadMore = useCallback(async () => {
    const last = real?.[real.length - 1]?.createdAt;
    if (!more || loadingMore || !last) return;
    setLoadingMore(true);
    try {
      const r = await fetchFeed(feed === 'nearby' ? 'foryou' : feed, me, last);
      setReal((cur) => [...(cur ?? []), ...r.posts.filter((p) => !(cur ?? []).some((c) => c.id === p.id))]);
      setLit((s) => new Set([...s, ...r.lit]));
      setMore(r.posts.length === PAGE);
    } catch {}
    setLoadingMore(false);
  }, [real, more, loadingMore, feed, me]);

  const castVote = useCallback(
    async (postId: string, i: number) => {
      setReal((cur) =>
        (cur ?? []).map((p) =>
          p.id === postId && p.poll && p.poll.myVote == null
            ? { ...p, poll: { ...p.poll, myVote: i, options: p.poll.options.map((o, j) => (j === i ? { ...o, votes: o.votes + 1 } : o)) } }
            : p,
        ),
      );
      try {
        await vote(me, postId, i);
      } catch {
        toast('Vote impossible');
      }
    },
    [me, toast],
  );

  const rows: Row[] = useMemo(() => {
    if (!real) return [];
    const out: Row[] = real.map((p) => ({ kind: 'post', post: p }));
    if (real.length === 0) out.push({ kind: 'empty' });
    if (real.length < 3) {
      out.push({ kind: 'samples' });
      samples.filter((p) => p.feeds.includes(feed) && !p.question).forEach((p) => out.push({ kind: 'post', post: p }));
    }
    return out;
  }, [real, feed]);

  const header = (
    <Column>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Wordmark />
        <View style={styles.topBtns}>
          <IconBtn label={unread ? `Notifications, ${unread} nouvelles` : 'Notifications'} dot={unread > 0} count={unread} onPress={() => router.push('/notifications')}>
            <Icon.Bell size={22} />
          </IconBtn>
          <IconBtn label="Messages" onPress={() => router.push('/messages')}>
            <Icon.Message size={22} />
          </IconBtn>
        </View>
      </View>
      <Pills items={FEEDS} value={feed} onChange={changeFeed} />
      <View style={{ height: 16 }} />
      <Stories people={stories} />
      <View style={{ height: 14 }} />
      <View style={styles.pad}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            const tracks = (real ?? []).filter((p) => p.voice).map((p) => ({ id: p.id, voice: p.voice!, author: p.author, title: p.text || 'Vocal' }));
            if (tracks.length) playQueue(tracks, 'Radio Pulse');
            else toast('Pas encore de vocal dans ce fil');
          }}
          style={styles.radio}>
          <Icon.Radio size={20} color={color.amber} />
          <View style={{ flex: 1 }}>
            <Text style={styles.radioTitle}>Mode radio</Text>
            <Text style={type.tiny}>Écoute tous les vocaux de ce fil à la suite, sans regarder l’écran</Text>
          </View>
          <Icon.Play size={18} color={color.text} />
        </Pressable>
        {feed === 'foryou' ? <QuestionCard /> : null}
      </View>
      {feed === 'nearby' ? <Text style={styles.note}>« À proximité » arrive avec la carte (phase 5) : on affiche tout le monde pour l’instant.</Text> : null}
      {error ? <Text style={[styles.note, { color: '#FF8A7A' }]}>Connexion impossible au serveur : {error}</Text> : null}
    </Column>
  );

  return (
    <Backdrop>
      <FlatList
        data={rows}
        keyExtractor={(r, i) => (r.kind === 'post' ? r.post.id : r.kind + i)}
        ListHeaderComponent={header}
        refreshControl={<RefreshControl refreshing={refreshing} tintColor={color.orange} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
        ListEmptyComponent={
          <Column>
            <View style={styles.pad}>
              <PostSkeleton />
              <PostSkeleton media={false} />
            </View>
          </Column>
        }
        renderItem={({ item, index }) => (
          <Column>
            {item.kind === 'post' ? (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 50).duration(300)} style={styles.pad}>
                <PostCard
                  post={item.post}
                  lit={item.post.real ? lit.has(item.post.id) : undefined}
                  onFlame={item.post.real ? (on) => flame(item.post.id, on) : undefined}
                  mine={item.post.authorId === me}
                  onDelete={() => remove(item.post.id)}
                  onVote={item.post.real ? (i) => castVote(item.post.id, i) : undefined}
                  onMore={
                    item.post.real && item.post.authorId
                      ? () =>
                          openSafetySheet(sheet, toast, me, { id: item.post.authorId!, name: item.post.author.name }, { postId: item.post.id }, () =>
                            setReal((r) => (r ?? []).filter((p) => p.authorId !== item.post.authorId)),
                          )
                      : undefined
                  }
                />
              </Animated.View>
            ) : item.kind === 'empty' ? (
              <View style={styles.pad}>
                <Glass style={styles.empty}>
                  <Text style={type.h2}>Sois le premier à publier</Text>
                  <Text style={[type.small, { marginTop: 6 }]}>Un vocal, une photo, une phrase : touche le bouton + en bas.</Text>
                  <Pressable onPress={() => router.push('/compose')} style={styles.emptyBtn}>
                    <Icon.Mic size={18} />
                    <Text style={styles.emptyBtnText}>Créer mon premier Pulse</Text>
                  </Pressable>
                </Glass>
              </View>
            ) : (
              <Text style={styles.samples}>Exemples pour voir le rendu (ils disparaissent quand le fil se remplit)</Text>
            )}
          </Column>
        )}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        ListFooterComponent={loadingMore ? <Text style={styles.samples}>Chargement…</Text> : undefined}
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      />
    </Backdrop>
  );
}

function IconBtn({ children, label, onPress, dot, count }: { children: React.ReactNode; label: string; onPress: () => void; dot?: boolean; count?: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}>
      {children}
      {dot ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{count && count > 9 ? '9+' : count}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14 },
  topBtns: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  badge: { position: 'absolute', top: 4, right: 3, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: color.pink, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: color.bg },
  badgeText: { fontFamily: font.bodySemi, fontSize: 10, color: '#fff' },
  badgeDot: { position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: color.pink, borderWidth: 1.5, borderColor: color.bg },
  pad: { paddingHorizontal: 16 },
  radio: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 14, borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,178,63,0.3)' },
  radioTitle: { fontFamily: font.bodySemi, fontSize: 15, color: color.text },
  note: { color: color.textMute, fontFamily: font.body, fontSize: 12, paddingHorizontal: 20, marginBottom: 12 },
  samples: { color: color.textMute, fontFamily: font.bodySemi, fontSize: 12, textAlign: 'center', paddingHorizontal: 24, marginTop: 6, marginBottom: 14 },
  empty: { padding: 20, marginBottom: 16 },
  emptyBtn: { marginTop: 14, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: color.orange },
  emptyBtnText: { fontFamily: font.bodySemi, fontSize: 14, color: '#fff' },
});
