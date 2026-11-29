import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Recording } from '@/audio/recorder';
import { VoicePlayer } from '@/components/feed/voice-player';
import { Avatar } from '@/components/ui/avatar';
import { Field, PrimaryButton } from '@/components/ui/field';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { Backdrop } from '@/components/ui/screen';
import { useToast } from '@/components/ui/toast';
import { VoiceCapture } from '@/components/ui/voice-capture';
import { mediaUrl, toUser, updateProfile, uploadMedia, type ProfilePatch } from '@/lib/api';
import { useSession } from '@/lib/session';
import { color, font, radius, type } from '@/theme/tokens';

const PASSIONS = ['BTP & Chantier', 'Pêche', 'Moto & GP', 'Auto', 'Sport & Fitness', 'Foot', 'Jeux vidéo', 'Tech & IA', 'Entrepreneuriat', 'Musique', 'Cuisine', 'Bricolage', 'Nature', 'Voyage', 'Photo', 'Cinéma & séries'];
const TINTS: [string, string][] = [['#FF7A1A', '#8B5CF6'], ['#FF3D8B', '#FFB23F'], ['#5B8CFF', '#8B5CF6'], ['#3DDC97', '#5B8CFF'], ['#FFB23F', '#3DDC97'], ['#C04CFD', '#FF3D8B']];

/** Edit your profile: photo, name, mood, bio, voice bio, passions, colours. */
export default function ProfileEdit() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { profile, session, refreshProfile } = useSession();
  const [name, setName] = useState(profile?.name ?? '');
  const [mood, setMood] = useState(profile?.mood ?? '');
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [passions, setPassions] = useState<string[]>(profile?.passions ?? []);
  const [tint, setTint] = useState<string[]>(profile?.tint ?? TINTS[0]);
  const [photo, setPhoto] = useState<{ uri: string; type: string } | null>(null);
  const [voice, setVoice] = useState<Recording | null>(null);
  const [dropVoice, setDropVoice] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!profile || !session) return null;
  const me = session.user.id;
  const preview = { ...toUser({ ...profile, name: name || profile.name, tint }), photo: photo ? { uri: photo.uri } : profile.avatar_path ? { uri: mediaUrl(profile.avatar_path) } : undefined };

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
    if (!res.canceled) setPhoto({ uri: res.assets[0].uri, type: res.assets[0].mimeType ?? 'image/jpeg' });
  };

  const save = async () => {
    setBusy(true);
    try {
      const patch: ProfilePatch = { name: name.trim() || profile.name, mood: mood.trim() || null, bio: bio.trim() || null, passions, tint };
      if (photo) patch.avatar_path = await uploadMedia(me, photo.uri, 'image', photo.type);
      if (voice) {
        patch.voice_bio_path = await uploadMedia(me, voice.uri, 'audio', voice.type);
        patch.voice_bio_duration = voice.duration;
        patch.voice_bio_peaks = voice.peaks;
      } else if (dropVoice) {
        patch.voice_bio_path = null;
        patch.voice_bio_duration = null;
        patch.voice_bio_peaks = null;
      }
      await updateProfile(me, patch);
      await refreshProfile();
      toast('Profil enregistré');
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      toast('Enregistrement impossible : ' + ((e as { message?: string }).message ?? ''));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Backdrop>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
          <Pressable accessibilityLabel="Fermer" onPress={() => router.back()} style={styles.close}>
            <Icon.Close size={22} />
          </Pressable>
          <Text style={type.h2}>Mon profil</Text>
          <View style={{ width: 44 }} />
        </View>
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled">
          <Pressable onPress={pick} style={{ alignItems: 'center', gap: 8 }} accessibilityLabel="Changer ma photo">
            {photo ? (
              <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
            ) : (
              <Avatar user={preview} size={104} ring="story" />
            )}
            <Text style={styles.link}>Changer ma photo</Text>
          </Pressable>

          <Field label="Nom affiché" value={name} onChangeText={setName} maxLength={40} />
          <Field label="En ce moment (humeur, facultatif)" value={mood} onChangeText={setMood} maxLength={60} placeholder="à fond sur le chantier, en vacances…" />
          <Field label="Bio (160 caractères)" value={bio} onChangeText={setBio} maxLength={160} multiline style={{ height: 90, paddingTop: 14, textAlignVertical: 'top' }} placeholder="Qui tu es, ce que tu aimes" />

          <Glass strong style={{ padding: 16 }}>
            <Text style={[type.name, { marginBottom: 4 }]}>Ma bio vocale</Text>
            <Text style={[type.small, { marginBottom: 12 }]}>20 secondes pour te présenter, avec ta vraie voix.</Text>
            {profile.voice_bio_path && !voice && !dropVoice ? (
              <View style={{ gap: 8 }}>
                <VoicePlayer track={{ id: 'bio-edit', voice: { src: { uri: mediaUrl(profile.voice_bio_path) }, duration: profile.voice_bio_duration ?? 0, peaks: profile.voice_bio_peaks ?? [] }, author: preview, title: 'Ta bio vocale' }} compact />
                <Pressable onPress={() => setDropVoice(true)}>
                  <Text style={styles.link}>Réenregistrer ou supprimer</Text>
                </Pressable>
              </View>
            ) : (
              <VoiceCapture me={preview} value={voice} onChange={setVoice} maxSeconds={30} />
            )}
          </Glass>

          <Text style={styles.label}>Mes passions</Text>
          <View style={styles.chips}>
            {PASSIONS.map((p) => {
              const on = passions.includes(p);
              return (
                <Pressable key={p} onPress={() => setPassions((x) => (on ? x.filter((y) => y !== p) : [...x, p].slice(0, 8)))} style={[styles.chip, on && styles.chipOn]}>
                  <Text style={[styles.chipText, on && { color: color.text }]}>{p}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>Mes couleurs</Text>
          <View style={styles.tints}>
            {TINTS.map((t) => (
              <Pressable key={t.join()} onPress={() => setTint(t)} style={[styles.tint, tint[0] === t[0] && tint[1] === t[1] && styles.tintOn]} accessibilityLabel={`Couleurs ${t.join(' et ')}`}>
                <LinearGradient colors={t} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              </Pressable>
            ))}
          </View>

          <PrimaryButton label="Enregistrer" onPress={save} busy={busy} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 8 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  body: { paddingHorizontal: 16, gap: 16, maxWidth: 560, width: '100%', alignSelf: 'center' },
  photo: { width: 104, height: 104, borderRadius: 52 },
  link: { fontFamily: font.bodySemi, fontSize: 14, color: color.amber },
  label: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSoft },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  chipOn: { borderColor: 'rgba(255,140,90,0.7)', backgroundColor: 'rgba(255,122,26,0.15)' },
  chipText: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSoft },
  tints: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  tint: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  tintOn: { borderColor: '#fff' },
});
