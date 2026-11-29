import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Recording } from '@/audio/recorder';
import { Icon } from '@/components/ui/icons';
import { Pills } from '@/components/ui/pills';
import { useToast } from '@/components/ui/toast';
import { VoiceCapture } from '@/components/ui/voice-capture';
import { toUser } from '@/lib/api';
import { useSession } from '@/lib/session';
import { createStory } from '@/lib/stories';
import { color, font, gradient, radius, type } from '@/theme/tokens';

const BACKS: [string, string][] = [['#FF7A1A', '#8B5CF6'], ['#FF3D8B', '#FFB23F'], ['#5B8CFF', '#8B5CF6'], ['#3DDC97', '#5B8CFF'], ['#141029', '#3A1D6E']];
type Kind = 'photo' | 'voice' | 'text';

/** Create a story that disappears after 24 hours: a photo, a voice note or a few words. */
export default function StoryNew() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, profile } = useSession();
  const [kind, setKind] = useState<Kind>('photo');
  const [image, setImage] = useState<{ uri: string; type: string } | null>(null);
  const [voice, setVoice] = useState<Recording | null>(null);
  const [text, setText] = useState('');
  const [back, setBack] = useState(BACKS[0]);
  const [busy, setBusy] = useState(false);
  if (!session || !profile) return null;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const pick = async (camera: boolean) => {
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return toast('Autorise l’appareil photo');
    }
    const res = camera ? await ImagePicker.launchCameraAsync({ quality: 0.8 }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (!res.canceled) setImage({ uri: res.assets[0].uri, type: res.assets[0].mimeType ?? 'image/jpeg' });
  };

  const ok = kind === 'photo' ? !!image : kind === 'voice' ? !!voice : text.trim().length > 0;
  const publish = async () => {
    setBusy(true);
    try {
      await createStory(session.user.id, { image: kind === 'photo' ? image ?? undefined : undefined, voice: kind === 'voice' ? voice ?? undefined : undefined, text, colors: back });
      toast('Story publiée pour 24 h');
      close();
    } catch (e) {
      toast('Publication impossible : ' + ((e as { message?: string }).message ?? ''));
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Pressable accessibilityLabel="Fermer" onPress={close} style={styles.close}><Icon.Close size={22} /></Pressable>
        <Text style={type.h2}>Nouvelle story</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Publier la story" disabled={!ok || busy} onPress={publish} style={[styles.publish, (!ok || busy) && { opacity: 0.4 }]}>
          <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
          {busy ? <ActivityIndicator color="#fff" size="small" /> : <Text style={styles.publishText}>Publier</Text>}
        </Pressable>
      </View>
      <View style={{ marginTop: 6 }}>
        <Pills items={[{ key: 'photo', label: 'Photo' }, { key: 'voice', label: 'Vocal' }, { key: 'text', label: 'Texte' }]} value={kind} onChange={setKind} />
      </View>
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 30 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.preview}>
          {kind === 'photo' && image ? (
            <Image source={{ uri: image.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <LinearGradient colors={back} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          )}
          {kind === 'photo' && !image ? (
            <View style={styles.center}>
              <Pressable onPress={() => pick(false)} style={styles.big}><Icon.Camera size={22} /><Text style={styles.bigText}>Choisir une photo</Text></Pressable>
              {Platform.OS !== 'web' ? <Pressable onPress={() => pick(true)} style={styles.big}><Icon.Camera size={22} /><Text style={styles.bigText}>Prendre une photo</Text></Pressable> : null}
            </View>
          ) : null}
          {kind === 'text' ? (
            <TextInput value={text} onChangeText={setText} placeholder="Écris quelque chose…" placeholderTextColor="rgba(255,255,255,0.6)" multiline maxLength={300} style={styles.storyText} accessibilityLabel="Texte de la story" />
          ) : null}
          {kind === 'voice' ? (
            <View style={[styles.center, { paddingHorizontal: 16 }]}>
              <VoiceCapture me={toUser(profile)} value={voice} onChange={setVoice} maxSeconds={60} />
            </View>
          ) : null}
          {kind === 'photo' && image ? (
            <TextInput value={text} onChangeText={setText} placeholder="Ajouter une légende" placeholderTextColor="rgba(255,255,255,0.7)" maxLength={300} style={styles.caption} />
          ) : null}
        </View>
        {kind !== 'photo' || !image ? (
          <View style={styles.backs}>
            {BACKS.map((b) => (
              <Pressable key={b.join()} onPress={() => setBack(b)} style={[styles.back, back === b && styles.backOn]} accessibilityLabel="Couleur de fond">
                <LinearGradient colors={b} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              </Pressable>
            ))}
          </View>
        ) : (
          <Pressable onPress={() => setImage(null)}><Text style={styles.link}>Changer de photo</Text></Pressable>
        )}
        <Text style={[type.tiny, { textAlign: 'center' }]}>Visible 24 h par les personnes qui te suivent.</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  publish: { height: 40, paddingHorizontal: 18, borderRadius: radius.pill, overflow: 'hidden', justifyContent: 'center', minWidth: 90, alignItems: 'center' },
  publishText: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  body: { padding: 16, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
  preview: { aspectRatio: 9 / 14, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#140F24', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  big: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 18, borderRadius: radius.pill, backgroundColor: 'rgba(7,8,15,0.45)' },
  bigText: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  storyText: { fontFamily: font.display, fontSize: 28, lineHeight: 34, color: '#fff', textAlign: 'center', padding: 24 },
  caption: { position: 'absolute', left: 12, right: 12, bottom: 12, minHeight: 44, borderRadius: 14, paddingHorizontal: 14, fontFamily: font.bodySemi, fontSize: 16, color: '#fff', backgroundColor: 'rgba(7,8,15,0.5)' },
  backs: { flexDirection: 'row', gap: 10, justifyContent: 'center' },
  back: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  backOn: { borderColor: '#fff' },
  link: { fontFamily: font.bodySemi, fontSize: 14, color: color.amber, textAlign: 'center' },
});
