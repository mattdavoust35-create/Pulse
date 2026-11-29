import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { memo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';

import { usePlayer } from '@/audio/player';
import type { Recording } from '@/audio/recorder';
import { Avatar } from '@/components/ui/avatar';
import { VoiceCapture } from '@/components/ui/voice-capture';
import { addComment, fetchComments, toUser } from '@/lib/api';
import { useSession } from '@/lib/session';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { useToast } from '@/components/ui/toast';
import type { Post } from '@/data/types';
import { color, font, gradient, radius, space, type } from '@/theme/tokens';
import { Scene } from './scene';
import { VoicePlayer } from './voice-player';

const ago = (m: number) => (m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`);
const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace('.0', '')} k` : String(n));

type CardProps = { post: Post; lit?: boolean; onFlame?: (on: boolean) => void; onDelete?: () => void; onMore?: () => void; onVote?: (i: number) => void; mine?: boolean };

export const PostCard = memo(function PostCard({ post, lit, onFlame, onDelete, onMore, onVote, mine }: CardProps) {
  const toast = useToast();
  const { author } = post;
  const track = post.voice ? { id: post.id, voice: post.voice, author, title: post.text || post.question?.prompt || `Vocal de ${author.name}` } : null;

  return (
    <Glass style={[styles.card, post.live && styles.cardLive]} glow={!!post.live}>
      <View style={styles.head}>
        <Pressable
          disabled={!post.authorHandle}
          onPress={() => post.authorHandle && router.push({ pathname: '/u/[handle]', params: { handle: post.authorHandle } })}
          accessibilityLabel={`Profil de ${author.name}`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flex: 1 }}>
        <Avatar user={author} size={44} ring={post.ephemeralHoursLeft ? 'story' : 'none'} speaking={!!post.live} />
        <View style={{ flex: 1 }}>
          <View style={styles.nameRow}>
            <Text style={type.name} numberOfLines={1}>{author.name}</Text>
            {author.verified ? <Icon.Verified size={15} /> : null}
          </View>
          <View style={styles.metaRow}>
            <Text style={type.tiny}>{ago(post.minutesAgo)}</Text>
            {post.place ? (
              <>
                <Text style={type.tiny}>·</Text>
                <Icon.Pin size={11} color={color.textMute} />
                <Text style={type.tiny}>{post.place}</Text>
              </>
            ) : null}
            {post.community ? <Text style={[type.tiny, { color: color.amber }]}>· {post.community}</Text> : null}
          </View>
        </View>
        </Pressable>
        {post.ephemeralHoursLeft ? (
          <View style={styles.badge}>
            <Icon.Hourglass size={13} color={color.amber} />
            <Text style={styles.badgeText}>{post.ephemeralHoursLeft} h</Text>
          </View>
        ) : (
          <Pressable hitSlop={10} accessibilityLabel="Plus d'options" onPress={() => (mine && onDelete ? onDelete() : onMore ? onMore() : toast('Exemple : rien à signaler ici'))}>
            <Icon.More size={20} color={color.textSoft} />
          </Pressable>
        )}
      </View>

      {post.mirrorOf ? (
        <Pressable
          onPress={() => post.mirrorOf && router.push({ pathname: '/post/[id]', params: { id: post.mirrorOf.id } })}
          accessibilityRole="link"
          accessibilityLabel={`En réponse au Pulse de ${post.mirrorOf.authorName}`}
          style={styles.mirror}>
          <Icon.Comment size={14} color={color.amber} />
          <Text style={styles.mirrorText} numberOfLines={2}>
            En réponse à <Text style={{ color: color.amber }}>{post.mirrorOf.authorName}</Text>
            {post.mirrorOf.text ? ` : « ${post.mirrorOf.text.slice(0, 90)} »` : ''}
          </Text>
        </Pressable>
      ) : null}
      {post.live ? <LiveBlock post={post} /> : null}
      {post.question ? <QuestionBlock post={post} /> : null}
      {post.text && !post.question && !(post.poll && post.poll.question === post.text) ? <Text style={[type.body, styles.text]}>{post.text}</Text> : null}
      {post.video ? <PostVideo url={post.video.url} /> : null}
      {post.images ? <Photos urls={post.images} hasVoice={!!post.voice} /> : post.media ? <Media keys={post.media} hasVoice={!!post.voice} /> : null}
      {track ? (
        <View style={{ marginTop: space.md }}>
          <VoicePlayer track={track} />
        </View>
      ) : null}
      {post.poll ? <Poll poll={post.poll} onVote={onVote} /> : null}
      {post.chain && track ? <ChainBar post={post} /> : null}

      <Actions post={post} lit={lit} onFlame={onFlame} />
    </Glass>
  );
});

/** A posted video: plays inline, no autoplay with sound. Native controls handle play/fullscreen. */
function PostVideo({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
  });
  return (
    <View style={[styles.media, { aspectRatio: 4 / 5, backgroundColor: '#000' }]}>
      <VideoView player={player} style={{ width: '100%', height: '100%' }} contentFit="contain" nativeControls />
    </View>
  );
}

function Media({ keys, hasVoice }: { keys: Post['media'] & {}; hasVoice: boolean }) {
  const { width } = useWindowDimensions();
  const [w, setW] = useState(Math.min(width, 640) - 64);
  const [page, setPage] = useState(0);
  if (keys.length === 1)
    return (
      <View style={styles.media}>
        <Scene k={keys[0]} />
        {hasVoice ? <VoiceTag /> : null}
      </View>
    );
  return (
    <View style={{ marginTop: space.md }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))}
        scrollEventThrottle={64}
        style={{ borderRadius: radius.md }}>
        {keys.map((key) => (
          <View key={key} style={[styles.media, { width: w, marginTop: 0 }]}>
            <Scene k={key} />
          </View>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {keys.map((key, i) => (
          <View key={key} style={[styles.dot, i === page && styles.dotOn]} />
        ))}
      </View>
    </View>
  );
}

function Photos({ urls, hasVoice }: { urls: string[]; hasVoice: boolean }) {
  const [w, setW] = useState(300);
  const [page, setPage] = useState(0);
  return (
    <View style={{ marginTop: space.md }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={64}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / w))} style={{ borderRadius: radius.md }}>
        {urls.map((u) => (
          <View key={u} style={[styles.media, { width: w, marginTop: 0 }]}>
            <Image source={{ uri: u }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
          </View>
        ))}
      </ScrollView>
      {hasVoice ? <View style={{ position: 'absolute', left: 0, top: 0 }}><VoiceTag /></View> : null}
      {urls.length > 1 ? (
        <View style={styles.dots}>
          {urls.map((u, i) => <View key={u} style={[styles.dot, i === page && styles.dotOn]} />)}
        </View>
      ) : null}
    </View>
  );
}

function VoiceTag() {
  return (
    <View style={styles.voiceTag}>
      <Icon.Mic size={13} color="#fff" />
      <Text style={styles.voiceTagText}>Photo + vocal</Text>
    </View>
  );
}

function LiveBlock({ post }: { post: Post }) {
  const toast = useToast();
  const live = post.live!;
  return (
    <View style={styles.live}>
      <View style={styles.liveTop}>
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.livePillText}>EN DIRECT</Text>
        </View>
        <Text style={type.small}>{k(live.listeners)} auditeurs</Text>
      </View>
      <Text style={[type.h2, { marginTop: 10 }]}>{live.title}</Text>
      <View style={styles.speakers}>
        {live.speakers.map((s, i) => (
          <View key={s.id} style={{ alignItems: 'center', gap: 6 }}>
            <Avatar user={s} size={54} ring="story" speaking={i === 0} />
            <Text style={type.tiny}>{s.name.split(' ')[0]}</Text>
          </View>
        ))}
      </View>
      <Pressable onPress={() => toast('Salons vocaux en direct : phase 4')} style={({ pressed }) => [styles.join, pressed && { opacity: 0.8 }]}>
        <LinearGradient colors={gradient.cool} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        <Icon.Headphones size={18} />
        <Text style={styles.joinText}>Rejoindre le salon</Text>
      </Pressable>
    </View>
  );
}

function QuestionBlock({ post }: { post: Post }) {
  const toast = useToast();
  const q = post.question!;
  return (
    <View style={styles.question}>
      <LinearGradient colors={['rgba(255,178,63,0.18)', 'rgba(139,92,246,0.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.qTop}>
        <Icon.Sparkle size={16} color={color.amber} />
        <Text style={[type.small, { color: color.amber }]}>Question du jour</Text>
      </View>
      <Text style={styles.qText}>{q.prompt}</Text>
      <Text style={type.small}>
        {q.answers} réponses, dont {q.voices} en vocal
      </Text>
      <View style={styles.qActions}>
        <Pressable onPress={() => toast('Répondre en vocal : phase 2')} style={styles.qBtn}>
          <Icon.Mic size={16} />
          <Text style={styles.qBtnText}>Répondre en vocal</Text>
        </Pressable>
        <Pressable onPress={() => toast('Répondre par écrit : phase 2')} style={[styles.qBtn, styles.qBtnGhost]}>
          <Icon.Text size={16} />
          <Text style={styles.qBtnText}>Écrire</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Poll({ poll, onVote }: { poll: NonNullable<Post['poll']>; onVote?: (i: number) => void }) {
  const [local, setLocal] = useState<number | null>(null);
  // real polls: the vote comes back from the database (myVote, counts include it)
  const vote = onVote ? (poll.myVote ?? null) : local;
  const setVote = (i: number) => (onVote ? onVote(i) : setLocal(i));
  const total = poll.options.reduce((s, o) => s + o.votes, 0) + (!onVote && vote !== null ? 1 : 0);
  return (
    <View style={{ marginTop: space.sm }}>
      <Text style={[type.body, { fontFamily: font.bodySemi, marginBottom: 10 }]}>{poll.question}</Text>
      {poll.options.map((o, i) => {
        const v = o.votes + (!onVote && vote === i ? 1 : 0);
        const pct = total ? Math.round((v / total) * 100) : 0;
        const on = vote === i;
        return (
          <Pressable
            key={o.label}
            disabled={vote !== null}
            onPress={() => {
              tap();
              setVote(i);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Voter ${o.label}`}
            style={[styles.opt, on && styles.optOn]}>
            {vote !== null ? (
              <View style={[StyleSheet.absoluteFill, { width: `${pct}%`, overflow: 'hidden' }]}>
                <LinearGradient colors={on ? gradient.warm : ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.06)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
              </View>
            ) : null}
            <Text style={styles.optText}>{o.label}</Text>
            {vote !== null ? <Text style={styles.optPct}>{pct} %</Text> : null}
          </Pressable>
        );
      })}
      <Text style={[type.tiny, { marginTop: 4 }]}>{vote === null ? 'Touche une réponse pour voter' : `${total} vote${total > 1 ? 's' : ''}`}</Text>
    </View>
  );
}

function ChainBar({ post }: { post: Post }) {
  const { playQueue } = usePlayer();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const listen = async () => {
    setBusy(true);
    try {
      const cs = (await fetchComments(post.id)).filter((c) => c.voice && !c.parentId && !c.isEcho);
      const first = { id: post.id, voice: post.voice!, author: post.author, title: post.text || 'Chaîne vocale' };
      playQueue([first, ...cs.map((c) => ({ id: 'c-' + c.id, voice: c.voice!, author: c.author, title: post.text || 'Chaîne vocale' }))], `Chaîne · ${cs.length + 1} voix`);
    } catch {
      toast('Lecture impossible');
    }
    setBusy(false);
  };
  return (
    <View style={styles.chain}>
      <View style={styles.chainTag}>
        <Icon.Rooms size={14} color={color.amber} />
        <Text style={styles.chainTagText}>Chaîne vocale · {post.stats.comments + 1} voix</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Pressable onPress={listen} style={styles.chainBtn} accessibilityRole="button">
          {busy ? <ActivityIndicator color="#fff" size="small" /> : <Icon.Headphones size={16} />}
          <Text style={styles.chainBtnText}>Écouter la chaîne</Text>
        </Pressable>
        <Pressable onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })} style={[styles.chainBtn, styles.chainGhost]} accessibilityRole="button">
          <Icon.Mic size={16} />
          <Text style={styles.chainBtnText}>Ajouter ma voix</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Echo: a voice reaction of a few seconds, more human than a like. */
function EchoButton({ post }: { post: Post }) {
  const toast = useToast();
  const { session, profile } = useSession();
  const [open, setOpen] = useState(false);
  const [rec, setRec] = useState<Recording | null>(null);
  const [busy, setBusy] = useState(false);
  if (!session || !profile) return null;
  const send = async () => {
    if (!rec) return;
    setBusy(true);
    try {
      await addComment(session.user.id, post.id, { voice: rec });
      setOpen(false);
      setRec(null);
      toast('Écho envoyé');
    } catch (e) {
      toast('Envoi impossible : ' + ((e as { message?: string }).message ?? ''));
    }
    setBusy(false);
  };
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Laisser un écho vocal" onPress={() => setOpen(true)} style={styles.act}>
        <Icon.Mic size={20} color={color.textSoft} />
        <Text style={styles.actText}>Écho</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.modalBack} onPress={() => setOpen(false)} />
        <View style={styles.modalWrap} pointerEvents="box-none">
          <Glass strong style={styles.modal}>
            <Text style={type.h2}>Un écho pour {post.author.name}</Text>
            <Text style={[type.small, { marginTop: 4, marginBottom: 14 }]}>Une réaction vocale de 6 secondes max : un rire, un « nan ?! », un bravo.</Text>
            <VoiceCapture me={toUser(profile)} value={rec} onChange={setRec} maxSeconds={6} />
            <Pressable onPress={send} disabled={!rec || busy} style={[styles.join, { marginTop: 16 }, (!rec || busy) && { opacity: 0.4 }]}>
              <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.joinText}>Envoyer l’écho</Text>}
            </Pressable>
          </Glass>
        </View>
      </Modal>
    </>
  );
}

function Actions({ post, lit: litProp, onFlame }: { post: Post; lit?: boolean; onFlame?: (on: boolean) => void }) {
  const toast = useToast();
  const [localLit, setLocalLit] = useState(false);
  const lit = onFlame ? !!litProp : localLit;
  const setLit = (f: (l: boolean) => boolean) => (onFlame ? onFlame(f(lit)) : setLocalLit(f));
  const base = post.stats.flames - (onFlame && litProp ? 1 : 0);
  const s = useSharedValue(1);
  const flame = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <View style={styles.actions}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={lit ? 'Retirer ta flamme' : 'Donner une flamme'}
        onPress={() => {
          tap();
          setLit((l) => !l);
          s.set(withSequence(withSpring(1.35, { damping: 6 }), withSpring(1)));
        }}
        style={styles.act}>
        <Animated.View style={flame}>
          <Icon.Flame size={22} color={lit ? color.orange : color.textSoft} filled={lit} />
        </Animated.View>
        <Text style={[styles.actText, lit && { color: color.orange }]}>{k(base + (lit ? 1 : 0))}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Commentaires" onPress={() => (post.real ? router.push({ pathname: '/post/[id]', params: { id: post.id } }) : toast('Exemple : publie un vrai Pulse pour commenter'))} style={styles.act}>
        <Icon.Comment size={21} color={color.textSoft} />
        <Text style={styles.actText}>{k(post.stats.comments)}</Text>
      </Pressable>
      {post.real ? <EchoButton post={post} /> : null}
      {post.real ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Répondre par un Pulse"
          onPress={() => router.push({ pathname: '/compose', params: { mirror: post.id } })}
          hitSlop={6}
          style={styles.act}>
          <Icon.Sparkle size={19} color={color.textSoft} />
          <Text style={styles.actText}>Miroir</Text>
        </Pressable>
      ) : null}
      {post.stats.listens ? (
        <View style={styles.act} accessibilityLabel={`${post.stats.listens} écoutes`}>
          <Icon.Headphones size={20} color={color.textSoft} />
          <Text style={styles.actText}>{k(post.stats.listens)}</Text>
        </View>
      ) : null}
      <View style={{ flex: 1 }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Partager" onPress={() => toast('Partage : phase 2')} hitSlop={8}>
        <Icon.Share size={21} color={color.textSoft} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: space.lg, marginBottom: space.lg },
  cardLive: { borderColor: 'rgba(255,61,139,0.4)' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2, flexWrap: 'wrap' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, height: 26, borderRadius: radius.pill, backgroundColor: 'rgba(255,178,63,0.12)' },
  badgeText: { fontFamily: font.bodySemi, fontSize: 12, color: color.amber },
  text: { marginTop: space.md },
  media: { marginTop: space.md, aspectRatio: 4 / 3, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#140F24' },
  voiceTag: { position: 'absolute', left: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 26, borderRadius: radius.pill, backgroundColor: 'rgba(7,8,15,0.6)' },
  voiceTagText: { fontFamily: font.bodySemi, fontSize: 12, color: '#fff' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  dotOn: { width: 18, backgroundColor: color.orange },
  live: { marginTop: space.md },
  liveTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  livePill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.live, paddingHorizontal: 10, height: 24, borderRadius: radius.pill },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' },
  livePillText: { fontFamily: font.bodySemi, fontSize: 11, color: '#fff', letterSpacing: 0.6 },
  speakers: { flexDirection: 'row', gap: 16, marginTop: space.lg, flexWrap: 'wrap' },
  join: { marginTop: space.lg, height: 48, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  joinText: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  question: { marginTop: space.md, borderRadius: radius.md, overflow: 'hidden', padding: space.lg, gap: 8, borderWidth: 1, borderColor: 'rgba(255,178,63,0.25)' },
  qTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qText: { fontFamily: font.display, fontSize: 19, lineHeight: 25, color: color.text, letterSpacing: -0.3 },
  qActions: { flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' },
  qBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: 'rgba(255,122,26,0.9)' },
  qBtnGhost: { backgroundColor: 'rgba(255,255,255,0.08)' },
  qBtnText: { fontFamily: font.bodySemi, fontSize: 14, color: '#fff' },
  opt: { height: 46, borderRadius: radius.sm, marginBottom: 8, overflow: 'hidden', justifyContent: 'space-between', alignItems: 'center', flexDirection: 'row', paddingHorizontal: 14, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  optOn: { borderColor: 'rgba(255,122,26,0.6)' },
  optText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
  optPct: { fontFamily: font.bodySemi, fontSize: 14, color: color.text, fontVariant: ['tabular-nums'] },
  chain: { marginTop: space.md, gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: 'rgba(255,178,63,0.08)', borderWidth: 1, borderColor: 'rgba(255,178,63,0.25)' },
  chainTag: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chainTagText: { fontFamily: font.bodySemi, fontSize: 13, color: color.amber },
  chainBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 40, borderRadius: radius.pill, backgroundColor: 'rgba(255,122,26,0.85)' },
  chainGhost: { backgroundColor: 'rgba(255,255,255,0.08)' },
  chainBtnText: { fontFamily: font.bodySemi, fontSize: 13, color: '#fff' },
  mirror: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: space.md, padding: 10, borderRadius: radius.sm, backgroundColor: 'rgba(255,178,63,0.07)', borderLeftWidth: 2, borderLeftColor: color.amber },
  mirrorText: { flex: 1, fontFamily: font.body, fontSize: 13, lineHeight: 18, color: color.textSoft },
  modalBack: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)' },
  modalWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
  modal: { width: '100%', maxWidth: 440, padding: 20 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: space.lg, flexWrap: 'wrap' },
  act: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 32 },
  actText: { fontFamily: font.bodySemi, fontSize: 14, color: color.textSoft, fontVariant: ['tabular-nums'] },
});
