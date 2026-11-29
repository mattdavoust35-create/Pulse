import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePlayer } from '@/audio/player';
import type { Recording } from '@/audio/recorder';
import { PostCard } from '@/components/feed/post-card';
import { VoicePlayer } from '@/components/feed/voice-player';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { Pills } from '@/components/ui/pills';
import { Backdrop } from '@/components/ui/screen';
import { useSheet } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/toast';
import { VoiceCapture } from '@/components/ui/voice-capture';
import type { Post } from '@/data/types';
import { addComment, fetchComments, fetchPost, setFlame, toUser, vote, type Comment } from '@/lib/api';
import { openSafetySheet } from '@/lib/safety';
import { useSession } from '@/lib/session';
import { color, font, radius, type } from '@/theme/tokens';

type Filter = 'all' | 'voice' | 'text';
const ago = (m: number) => (m < 1 ? 'à l’instant' : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`);

/** A post and its conversation: text and voice comments, one level of replies, listen-to-all. */
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const sheet = useSheet();
  const { playQueue } = usePlayer();
  const { session, profile } = useSession();
  const meId = session?.user.id ?? '';
  const [post, setPost] = useState<Post | null>(null);
  const [lit, setLit] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [text, setText] = useState('');
  const [voice, setVoice] = useState<Recording | null>(null);
  const [image, setImage] = useState<{ uri: string; type: string } | null>(null);
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([fetchPost(id, meId), fetchComments(id)]);
      if (p) {
        setPost(p.post);
        setLit(p.lit);
      }
      setComments(c);
    } catch {
      toast('Chargement impossible');
      setComments([]);
    }
  }, [id, meId, toast]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetching on mount; state is set after the network answers
    load();
  }, [load]);

  // Conversation tree: each reply can open its own branch. Depth-first order, indentation capped
  // at 4 levels so it stays readable on a phone; branches can be folded.
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const tree = useMemo(() => {
    const all = comments ?? [];
    const kids = new Map<string | null, Comment[]>();
    all.forEach((c) => kids.set(c.parentId, [...(kids.get(c.parentId) ?? []), c]));
    const keep = (c: Comment) => filter === 'all' || (filter === 'voice' ? !!c.voice : !c.voice);
    const count = (c: Comment): number => (kids.get(c.id) ?? []).reduce((n, k) => n + 1 + count(k), 0);
    const out: { c: Comment; depth: number; replies: number }[] = [];
    const walk = (parent: string | null, depth: number) => {
      for (const c of kids.get(parent) ?? []) {
        if (filter === 'all' || keep(c)) out.push({ c, depth, replies: count(c) });
        if (!folded.has(c.id)) walk(c.id, filter === 'all' ? depth + 1 : depth);
      }
    };
    walk(null, 0);
    return out;
  }, [comments, filter, folded]);

  const voices = (comments ?? []).filter((c) => c.voice);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (res.canceled) return;
    const a = res.assets[0];
    if (a.fileSize && a.fileSize > 10 * 1024 * 1024) return toast('Image trop lourde : 10 Mo maximum');
    setImage({ uri: a.uri, type: a.mimeType ?? 'image/jpeg' });
  };
  const empty = !text.trim() && !voice && !image;

  const send = async () => {
    if (empty) return;
    setSending(true);
    try {
      await addComment(meId, id, { text, voice: voice ?? undefined, image: image ?? undefined, parentId: replyTo ? replyTo.id : null });
      setText('');
      setVoice(null);
      setImage(null);
      setReplyTo(null);
      setComments(await fetchComments(id));
    } catch (e) {
      toast('Envoi impossible : ' + ((e as { message?: string }).message ?? ''));
    } finally {
      setSending(false);
    }
  };

  if (!profile) return null;
  const me = toUser(profile);

  return (
    <Backdrop>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.head, { paddingTop: insets.top + 6 }]}>
          <Pressable accessibilityLabel="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
            <Icon.Share size={20} />
          </Pressable>
          <Text style={type.h2}>Commentaires{comments ? ` (${comments.length})` : ''}</Text>
        </View>
        <FlatList
          data={tree}
          keyExtractor={(t) => t.c.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View>
              {post ? (
                <PostCard
                  post={post}
                  mine={post.authorId === meId}
                  onDelete={undefined}
                  onMore={post.authorId && post.authorId !== meId ? () => openSafetySheet(sheet, toast, meId, { id: post.authorId!, name: post.author.name }, { postId: post.id }, () => router.back()) : undefined}
                  lit={lit}
                  onVote={async (i) => {
                    setPost((x) => (x && x.poll && x.poll.myVote == null ? { ...x, poll: { ...x.poll, myVote: i, options: x.poll.options.map((o, j) => (j === i ? { ...o, votes: o.votes + 1 } : o)) } } : x));
                    try { await vote(meId, id, i); } catch { toast('Vote impossible'); }
                  }}
                  onFlame={async (on) => { setLit(on); try { await setFlame(id, meId, on); } catch { setLit(!on); } }} />
              ) : (
                <ActivityIndicator color={color.orange} style={{ margin: 30 }} />
              )}
              <View style={{ marginHorizontal: -16 }}>
                <Pills items={[{ key: 'all', label: 'Tous' }, { key: 'voice', label: 'Vocaux', icon: <Icon.Rooms size={15} /> }, { key: 'text', label: 'Texte' }]} value={filter} onChange={setFilter} />
              </View>
              {voices.length > 1 ? (
                <Pressable
                  onPress={() => playQueue(voices.map((c) => ({ id: 'c-' + c.id, voice: c.voice!, author: c.author, title: `Vocal de ${c.author.name}` })))}
                  style={styles.listenAll}>
                  <Icon.Headphones size={18} />
                  <Text style={styles.listenText}>Écouter les {voices.length} vocaux à la suite</Text>
                </Pressable>
              ) : null}
            </View>
          }
          ListEmptyComponent={comments ? <Text style={styles.empty}>Pas encore de commentaire. Lance la discussion, à l’écrit ou en vocal.</Text> : undefined}
          renderItem={({ item: { c, depth, replies } }) => (
            <View style={[styles.row, { marginLeft: Math.min(depth, 4) * 22 }, depth ? styles.branch : null]}>
              <Avatar user={c.author} size={depth ? 32 : 40} />
              <View style={{ flex: 1, gap: 6 }}>
                <View style={styles.nameRow}>
                  <Text style={type.name}>{c.author.name}</Text>
                  <Text style={type.tiny}>{ago(c.minutesAgo)}</Text>
                  {c.isEcho ? <Text style={styles.echo}>Écho</Text> : null}
                </View>
                {c.voice ? <VoicePlayer track={{ id: 'c-' + c.id, voice: c.voice, author: c.author, title: `Vocal de ${c.author.name}` }} compact /> : null}
                {c.image ? (
                  <Image source={{ uri: c.image }} style={styles.cImage} contentFit="cover" accessibilityLabel={`Image de ${c.author.name}`} />
                ) : null}
                {c.text ? (
                  <View style={styles.bubble}>
                    <Text style={type.body}>{c.text}</Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <Pressable onPress={() => setReplyTo(c)} hitSlop={6}>
                    <Text style={styles.replyBtn}>Répondre</Text>
                  </Pressable>
                  {replies ? (
                    <Pressable
                      hitSlop={6}
                      onPress={() => setFolded((f) => { const n = new Set(f); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })}>
                      <Text style={[styles.replyBtn, { color: color.amber }]}>
                        {folded.has(c.id) ? `Ouvrir la branche (${replies})` : `Replier (${replies})`}
                      </Text>
                    </Pressable>
                  ) : null}
                  {c.authorId !== meId ? (
                    <Pressable
                      hitSlop={6}
                      onPress={() =>
                        openSafetySheet(sheet, toast, meId, { id: c.authorId, name: c.author.name }, { commentId: c.id }, () =>
                          setComments((cs) => (cs ?? []).filter((x) => x.authorId !== c.authorId)),
                        )
                      }>
                      <Text style={styles.replyBtn}>Signaler</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            </View>
          )}
        />

        <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
          {replyTo ? (
            <View style={styles.replying}>
              <Text style={type.small} numberOfLines={1}>Réponse à {replyTo.author.name}</Text>
              <Pressable onPress={() => setReplyTo(null)} hitSlop={8}>
                <Icon.Close size={16} />
              </Pressable>
            </View>
          ) : null}
          {image ? (
            <View style={styles.preview}>
              <Image source={{ uri: image.uri }} style={styles.previewImg} contentFit="cover" />
              <Pressable onPress={() => setImage(null)} accessibilityLabel="Retirer l’image" style={styles.previewX}>
                <Icon.Close size={14} />
              </Pressable>
            </View>
          ) : null}
          {voice ? <VoiceCapture me={me} value={voice} onChange={setVoice} size="compact" maxSeconds={120} /> : null}
          <View style={styles.bar}>
            {!voice ? <VoiceCapture me={me} value={null} onChange={setVoice} size="compact" maxSeconds={120} /> : null}
            <Pressable onPress={pickImage} accessibilityLabel="Ajouter une photo ou un GIF" style={styles.pic}>
              <Icon.Camera size={20} color={image ? color.amber : color.text} />
            </Pressable>
            <TextInput value={text} onChangeText={setText} placeholder="Répondre…" placeholderTextColor={color.textMute} style={styles.input} maxLength={1000} multiline accessibilityLabel="Commentaire" />
            <Pressable onPress={send} disabled={sending || empty} accessibilityLabel="Envoyer" style={[styles.send, (sending || empty) && { opacity: 0.4 }]}>
              {sending ? <ActivityIndicator color="#fff" size="small" /> : <Icon.Share size={20} />}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', transform: [{ scaleX: -1 }] },
  list: { paddingHorizontal: 16, paddingBottom: 20, gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' },
  listenAll: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: radius.pill, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,140,90,0.55)', marginTop: 14 },
  listenText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
  empty: { fontFamily: font.body, fontSize: 14, color: color.textMute, textAlign: 'center', marginTop: 20 },
  row: { flexDirection: 'row', gap: 12 },
  branch: { borderLeftWidth: 2, borderLeftColor: 'rgba(255,140,90,0.35)', paddingLeft: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  echo: { fontFamily: font.bodySemi, fontSize: 11, color: color.amber, backgroundColor: 'rgba(255,178,63,0.12)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  bubble: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cImage: { width: 220, maxWidth: '100%', aspectRatio: 1, borderRadius: 14, backgroundColor: '#140F24' },
  preview: { width: 74, height: 74, borderRadius: 12, overflow: 'hidden', marginLeft: 6 },
  previewImg: { width: '100%', height: '100%' },
  previewX: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(7,8,15,0.7)', alignItems: 'center', justifyContent: 'center' },
  pic: { width: 44, height: 52, alignItems: 'center', justifyContent: 'center' },
  replyBtn: { fontFamily: font.bodySemi, fontSize: 12, color: color.textMute },
  composer: { paddingHorizontal: 12, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(7,8,15,0.92)' },
  replying: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, maxWidth: 640, width: '100%', alignSelf: 'center' },
  input: { flex: 1, minHeight: 52, maxHeight: 120, borderRadius: 26, paddingHorizontal: 18, paddingTop: 15, paddingBottom: 12, fontFamily: font.body, fontSize: 16, color: color.text, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  send: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center' },
});
