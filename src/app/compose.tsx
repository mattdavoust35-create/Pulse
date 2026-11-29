import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Recording } from '@/audio/recorder';
import { Avatar } from '@/components/ui/avatar';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { useToast } from '@/components/ui/toast';
import { VoiceCapture } from '@/components/ui/voice-capture';
import { createPost, fetchPost, toUser } from '@/lib/api';
import type { Post } from '@/data/types';
import { myCommunities } from '@/lib/communities';
import { useSession } from '@/lib/session';
import { color, font, gradient, radius, type } from '@/theme/tokens';


/** Create a Pulse: text, up to 4 photos or one video, a real voice recording, an optional poll, 24 h mode.
 *  With ?mirror=<postId> it becomes a Miroir: a Pulse that answers another Pulse. */
const VIDEO_MAX_S = 60;
/** The browser picker gives no duration: read it from the file's metadata. */
const webVideoSeconds = (uri: string) =>
  new Promise<number>((resolve) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => resolve(Number.isFinite(v.duration) ? v.duration : 0);
    v.onerror = () => resolve(0);
    v.src = uri;
  });
const VIDEO_MAX_BYTES = 25 * 1024 * 1024;

export default function Compose() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, profile } = useSession();
  const [text, setText] = useState('');
  const [images, setImages] = useState<{ uri: string; type: string }[]>([]);
  const [voice, setVoice] = useState<Recording | null>(null);
  const [poll, setPoll] = useState<string[] | null>(null);
  const [ephemeral, setEphemeral] = useState(false);
  const [chain, setChain] = useState(false);
  const [video, setVideo] = useState<{ uri: string; type: string; duration: number } | null>(null);
  const params = useLocalSearchParams<{ community?: string; mirror?: string }>();
  const [mirror, setMirror] = useState<Post | null>(null);
  const [mine, setMine] = useState<{ id: string; slug: string; name: string }[]>([]);
  const [community, setCommunity] = useState<{ id: string; slug: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!session) return;
    myCommunities(session.user.id).then((list) => {
      setMine(list);
      if (params.community) setCommunity(list.find((c) => c.slug === params.community) ?? null);
    });
  }, [session, params.community]);
  useEffect(() => {
    if (!session || !params.mirror) return;
    fetchPost(params.mirror, session.user.id).then((r) => setMirror(r?.post ?? null));
  }, [session, params.mirror]);
  if (!session || !profile) return null;
  const me = toUser(profile);

  const pick = async () => {
    tap();
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: 4 - images.length, quality: 0.8 });
    if (res.canceled) return;
    setImages((cur) => [...cur, ...res.assets.map((a) => ({ uri: a.uri, type: a.mimeType ?? 'image/jpeg' }))].slice(0, 4));
  };
  const shoot = async () => {
    tap();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return toast('Autorise l’appareil photo pour prendre une photo');
    const res = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!res.canceled) setImages((cur) => [...cur, { uri: res.assets[0].uri, type: res.assets[0].mimeType ?? 'image/jpeg' }].slice(0, 4));
  };

  const pickVideo = async () => {
    tap();
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], videoMaxDuration: VIDEO_MAX_S, quality: 1 });
    if (res.canceled) return;
    const a = res.assets[0];
    // native pickers give milliseconds; the web picker gives seconds (or 0 when it could not read it)
    let seconds = Platform.OS === 'web' ? a.duration ?? 0 : (a.duration ?? 0) / 1000;
    if (!seconds && Platform.OS === 'web') seconds = await webVideoSeconds(a.uri);
    if (seconds > VIDEO_MAX_S + 1) return toast(`Vidéo trop longue : ${VIDEO_MAX_S} s maximum`);
    if (a.fileSize && a.fileSize > VIDEO_MAX_BYTES) return toast('Vidéo trop lourde : 25 Mo maximum');
    let type = a.mimeType ?? 'video/mp4';
    if (!/^video\/(mp4|quicktime|webm)$/.test(type)) {
      if (Platform.OS === 'web') return toast('Format non pris en charge : MP4, MOV ou WebM');
      type = 'video/mp4';
    }
    if (Platform.OS === 'web' && !a.fileSize) {
      const blob = await (await fetch(a.uri)).blob();
      if (blob.size > VIDEO_MAX_BYTES) return toast('Vidéo trop lourde : 25 Mo maximum');
    }
    setImages([]);
    setVideo({ uri: a.uri, type, duration: Math.round(seconds * 10) / 10 });
  };

  const pollOk = !poll || (poll.filter((o) => o.trim()).length >= 2 && text.trim().length > 0);
  const canPost = (text.trim() || images.length || voice || video) && pollOk && !busy;

  const publish = async () => {
    if (!canPost) return;
    setBusy(true);
    try {
      await createPost(session.user.id, {
        text,
        images: video ? [] : images,
        video: video ?? undefined,
        mirrorOf: mirror?.id,
        voice: voice ?? undefined,
        poll: poll ? { question: text.trim(), options: poll.map((o) => o.trim()).filter(Boolean) } : undefined,
        ephemeral,
        community: community?.name,
        communityId: community?.id,
        chain,
      });
      toast('Ton Pulse est en ligne');
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      toast('Publication impossible : ' + ((e as { message?: string }).message ?? 'erreur'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <LinearGradient colors={['rgba(139,92,246,0.25)', 'rgba(7,8,15,0)']} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 0.6, y: 0.6 }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
          <Pressable accessibilityLabel="Fermer" onPress={() => router.back()} style={styles.close}>
            <Icon.Close size={22} />
          </Pressable>
          <Text style={type.h2}>{mirror ? 'Miroir' : 'Créer un Pulse'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Publier" disabled={!canPost} onPress={publish} style={[styles.publish, !canPost && { opacity: 0.4 }]}>
            <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
            {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.publishText}>Publier</Text>}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled">
          {mirror ? (
            <View style={styles.mirror}>
              <Text style={type.tiny}>En réponse au Pulse de {mirror.author.name}</Text>
              <Text style={[type.small, { color: color.text }]} numberOfLines={3}>
                {mirror.text || mirror.question?.prompt || (mirror.voice ? 'Vocal' : mirror.images ? 'Photo' : 'Pulse')}
              </Text>
              <Pressable onPress={() => setMirror(null)} hitSlop={6}>
                <Text style={[type.tiny, { color: color.amber }]}>Ne plus répondre à ce Pulse</Text>
              </Pressable>
            </View>
          ) : null}
          <View style={styles.writeRow}>
            <Avatar user={me} size={44} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={poll ? 'Ta question…' : 'Raconte, ou parle plutôt 👇'}
              placeholderTextColor={color.textMute}
              multiline
              maxLength={2000}
              style={styles.input}
              accessibilityLabel="Texte du Pulse"
            />
          </View>

          {images.length ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
              {images.map((im) => (
                <View key={im.uri} style={styles.thumb}>
                  <Image source={{ uri: im.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  <Pressable onPress={() => setImages((c) => c.filter((x) => x.uri !== im.uri))} style={styles.thumbX} accessibilityLabel="Retirer la photo">
                    <Icon.Close size={14} />
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          ) : null}

          {video ? (
            <View style={styles.videoBox}>
              <Icon.Video size={22} color={color.amber} />
              <Text style={[type.small, { flex: 1, color: color.text }]}>Vidéo prête · {Math.round(video.duration)} s</Text>
              <Pressable onPress={() => setVideo(null)} accessibilityLabel="Retirer la vidéo" style={styles.thumbX}>
                <Icon.Close size={14} />
              </Pressable>
            </View>
          ) : null}

          {poll ? (
            <Glass style={{ padding: 14, gap: 8 }}>
              {poll.map((o, i) => (
                <TextInput
                  key={i}
                  value={o}
                  onChangeText={(t) => setPoll((p) => (p ? p.map((x, j) => (j === i ? t : x)) : p))}
                  placeholder={`Choix ${i + 1}`}
                  placeholderTextColor={color.textMute}
                  maxLength={60}
                  style={styles.opt}
                />
              ))}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {poll.length < 4 ? <Chip label="Ajouter un choix" onPress={() => setPoll((p) => (p ? [...p, ''] : p))} /> : null}
                <Chip label="Retirer le sondage" onPress={() => setPoll(null)} />
              </View>
            </Glass>
          ) : null}

          <Glass strong style={styles.studio}>
            <Text style={[type.small, { textAlign: 'center', marginBottom: 6 }]}>Ton vocal (2 min max)</Text>
            <VoiceCapture me={me} value={voice} onChange={setVoice} />
          </Glass>

          <View style={styles.tools}>
            <Tool icon="Camera" label="Galerie" onPress={() => (video ? toast('Une vidéo ou des photos, pas les deux') : pick())} />
            {Platform.OS !== 'web' ? <Tool icon="Camera" label="Photo" onPress={shoot} /> : null}
            <Tool icon="Poll" label="Sondage" on={!!poll} onPress={() => setPoll((p) => (p ? null : ['', '']))} />
            <Tool icon="Hourglass" label="24 h" on={ephemeral} onPress={() => setEphemeral((e) => !e)} />
            <Tool icon="Rooms" label="Chaîne vocale" on={chain} onPress={() => (voice ? setChain((c) => !c) : toast('Enregistre d’abord ton vocal : les autres ajouteront le leur à la suite'))} />
            <Tool icon="Video" label="Vidéo" on={!!video} onPress={pickVideo} />
          </View>

          <Text style={[type.small, { marginTop: 4 }]}>Publier dans une communauté (facultatif)</Text>
          <View style={styles.chips}>
            {mine.length ? (
              mine.map((c) => <Chip key={c.id} label={c.name} on={community?.id === c.id} onPress={() => setCommunity((x) => (x?.id === c.id ? null : c))} />)
            ) : (
              <Text style={type.tiny}>Rejoins des communautés dans Découvrir pour publier dedans.</Text>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Tool({ icon, label, onPress, on }: { icon: keyof typeof Icon; label: string; onPress: () => void; on?: boolean }) {
  const I = Icon[icon];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.tool, on && styles.toolOn]}>
      <I size={20} color={on ? color.amber : color.text} />
      <Text style={[styles.toolText, on && { color: color.amber }]}>{label}</Text>
    </Pressable>
  );
}

function Chip({ label, onPress, on }: { label: string; onPress: () => void; on?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && { color: color.text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  publish: { height: 40, paddingHorizontal: 18, borderRadius: radius.pill, overflow: 'hidden', justifyContent: 'center', minWidth: 90, alignItems: 'center' },
  publishText: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  body: { paddingHorizontal: 16, gap: 16, maxWidth: 640, width: '100%', alignSelf: 'center' },
  writeRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  input: { flex: 1, minHeight: 70, fontFamily: font.body, fontSize: 17, lineHeight: 24, color: color.text, paddingTop: 10 },
  thumb: { width: 110, height: 140, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: '#140F24' },
  thumbX: { position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(7,8,15,0.7)', alignItems: 'center', justifyContent: 'center' },
  opt: { height: 46, borderRadius: radius.sm, paddingHorizontal: 14, fontFamily: font.body, fontSize: 16, color: color.text, backgroundColor: 'rgba(255,255,255,0.06)' },
  mirror: { gap: 4, padding: 12, borderRadius: 12, backgroundColor: 'rgba(255,178,63,0.08)', borderLeftWidth: 2, borderLeftColor: color.amber },
  videoBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.06)' },
  studio: { paddingVertical: 18, paddingHorizontal: 14 },
  tools: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 42, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  toolOn: { borderColor: 'rgba(255,178,63,0.6)', backgroundColor: 'rgba(255,178,63,0.1)' },
  toolText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  chipOn: { borderColor: 'rgba(255,140,90,0.7)', backgroundColor: 'rgba(255,122,26,0.15)' },
  chipText: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSoft },
});
