import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { usePlayer } from '@/audio/player';
import type { Recording } from '@/audio/recorder';
import { Avatar } from '@/components/ui/avatar';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/toast';
import { VoiceCapture } from '@/components/ui/voice-capture';
import { answerQuestion, fetchAnswers, fetchQuestion, toUser, type Answer, type DailyQuestion } from '@/lib/api';
import { useSession } from '@/lib/session';
import { color, font, gradient, radius, type } from '@/theme/tokens';
import { VoicePlayer } from './voice-player';

/**
 * Question of the day: answer by voice (or in writing) to unlock everyone else's answers.
 * No streaks, no penalty for skipping a day.
 */
export function QuestionCard() {
  const toast = useToast();
  const { playQueue } = usePlayer();
  const { session, profile } = useSession();
  const me = session?.user.id ?? '';
  const [q, setQ] = useState<DailyQuestion | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [open, setOpen] = useState(false);
  const [voice, setVoice] = useState<Recording | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const load = useCallback(async () => {
    const d = await fetchQuestion().catch(() => null);
    setQ(d);
    if (d?.answered) setAnswers(await fetchAnswers(d.day, me).catch(() => []));
  }, [me]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch, state is set after the network answers
    load();
  }, [load]);

  if (!q || !profile) return null;
  const meUser = toUser(profile);

  const send = async () => {
    if (!voice && !text.trim()) return;
    setBusy(true);
    try {
      await answerQuestion(me, { text, voice: voice ?? undefined });
      setVoice(null);
      setText('');
      setOpen(false);
      toast('Réponse envoyée : écoute celles des autres');
      await load();
    } catch (e) {
      toast('Envoi impossible : ' + ((e as { message?: string }).message ?? ''));
    } finally {
      setBusy(false);
    }
  };

  const voices = answers.filter((a) => a.voice);
  const shown = showAll ? answers : answers.slice(0, 3);

  return (
    <Glass glow style={styles.card}>
      <LinearGradient colors={['rgba(255,178,63,0.16)', 'rgba(139,92,246,0.18)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <View style={styles.top}>
        <Icon.Sparkle size={16} color={color.amber} />
        <Text style={[type.small, { color: color.amber }]}>Question du jour</Text>
        <View style={{ flex: 1 }} />
        <Text style={type.tiny}>{q.count} réponse{q.count > 1 ? 's' : ''}</Text>
      </View>
      <Text style={styles.prompt}>{q.prompt}</Text>

      {!q.answered ? (
        open ? (
          <View style={{ gap: 12, marginTop: 6 }}>
            <VoiceCapture me={meUser} value={voice} onChange={setVoice} maxSeconds={60} />
            <TextInput value={text} onChangeText={setText} placeholder="…ou écris ta réponse" placeholderTextColor={color.textMute} maxLength={500} multiline style={styles.input} />
            <Pressable onPress={send} disabled={busy || (!voice && !text.trim())} style={[styles.btn, (busy || (!voice && !text.trim())) && { opacity: 0.45 }]}>
              <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Envoyer ma réponse</Text>}
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 8, marginTop: 6 }}>
            <Pressable onPress={() => setOpen(true)} style={styles.btn} accessibilityRole="button">
              <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
              <Icon.Mic size={18} />
              <Text style={styles.btnText}>Répondre pour écouter les autres</Text>
            </Pressable>
            <Text style={[type.tiny, { textAlign: 'center' }]}>Les réponses se débloquent quand tu as répondu. Pas obligé de répondre tous les jours.</Text>
          </View>
        )
      ) : (
        <View style={{ gap: 10, marginTop: 4 }}>
          {voices.length > 1 ? (
            <Pressable
              onPress={() => playQueue(voices.map((a) => ({ id: 'a-' + a.id, voice: a.voice!, author: a.author, title: q.prompt })), 'Question du jour')}
              style={styles.listen}>
              <Icon.Headphones size={18} />
              <Text style={styles.listenText}>Écouter les {voices.length} réponses à la suite</Text>
            </Pressable>
          ) : null}
          {shown.map((a) => (
            <View key={a.id} style={styles.answer}>
              <Pressable onPress={() => !a.mine && router.push({ pathname: '/u/[handle]', params: { handle: a.authorHandle } })}>
                <Avatar user={a.author} size={34} />
              </Pressable>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={type.name}>{a.mine ? 'Toi' : a.author.name}</Text>
                {a.voice ? <VoicePlayer track={{ id: 'a-' + a.id, voice: a.voice, author: a.author, title: q.prompt }} compact /> : null}
                {a.text ? <Text style={type.body}>{a.text}</Text> : null}
              </View>
            </View>
          ))}
          {answers.length > 3 ? (
            <Pressable onPress={() => setShowAll((x) => !x)}>
              <Text style={styles.more}>{showAll ? 'Voir moins' : `Voir les ${answers.length} réponses`}</Text>
            </Pressable>
          ) : null}
          {answers.length === 1 ? <Text style={type.small}>Tu es le premier à répondre aujourd’hui. Reviens plus tard pour écouter les autres.</Text> : null}
        </View>
      )}
    </Glass>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginBottom: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  prompt: { fontFamily: font.display, fontSize: 20, lineHeight: 26, color: color.text, letterSpacing: -0.3, marginTop: 8, marginBottom: 6 },
  input: { minHeight: 46, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 10, fontFamily: font.body, fontSize: 16, color: color.text, backgroundColor: 'rgba(255,255,255,0.06)' },
  btn: { height: 48, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  listen: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: radius.pill, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,140,90,0.55)' },
  listenText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
  answer: { flexDirection: 'row', gap: 10 },
  more: { fontFamily: font.bodySemi, fontSize: 13, color: color.amber },
});
