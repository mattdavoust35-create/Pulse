import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { fmt } from '@/audio/player';
import { canTranscribe, useVoiceRecorder, type Recording } from '@/audio/recorder';
import { VoicePlayer } from '@/components/feed/voice-player';
import type { User } from '@/data/types';
import { color, font, gradient, radius } from '@/theme/tokens';
import { Icon } from './icons';
import { tap } from './pills';

type Props = { me: User; value: Recording | null; onChange: (r: Recording | null) => void; size?: 'large' | 'compact'; maxSeconds?: number };

/**
 * Record, listen back, redo or delete a voice clip. Large = the studio in the composer,
 * compact = the mic inside a comment bar.
 */
export function VoiceCapture({ me, value, onChange, size = 'large', maxSeconds }: Props) {
  const rec = useVoiceRecorder(maxSeconds);
  const [localErr, setLocalErr] = useState<string | null>(null);
  const glow = useSharedValue(0);
  useEffect(() => {
    glow.value = rec.recording ? withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true) : withTiming(0);
  }, [rec.recording, glow]);
  const halo = useAnimatedStyle(() => ({ opacity: 0.35 + glow.value * 0.5, transform: [{ scale: 1 + glow.value * 0.18 }] }));

  const finish = async () => {
    const r = await rec.stop();
    if (!r) setLocalErr('Vocal trop court, réessaie.');
    onChange(r);
  };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- stop automatically when the time limit is reached
    if (rec.tooLong) finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec.tooLong]);

  const startRec = async () => {
    tap();
    setLocalErr(null);
    onChange(null);
    await rec.start();
  };
  const err = rec.error || localErr;

  if (value && !rec.recording) {
    return (
      <View style={{ gap: 8 }}>
        <VoicePlayer track={{ id: 'draft-' + value.uri, voice: { src: { uri: value.uri }, duration: value.duration, peaks: value.peaks }, author: me, title: 'Ton vocal' }} compact={size === 'compact'} />
        {size === 'large' ? (
          <Text style={styles.transcript}>{value.transcript ? `Transcription : « ${value.transcript} »` : canTranscribe ? 'Pas de transcription (rien n’a été reconnu).' : 'Transcription indisponible dans ce navigateur (essaie Chrome ou Safari).'}</Text>
        ) : null}
        <View style={styles.row}>
          <Pressable onPress={startRec} style={styles.ghost} accessibilityLabel="Recommencer le vocal">
            <Icon.Mic size={16} />
            <Text style={styles.ghostText}>Recommencer</Text>
          </Pressable>
          <Pressable onPress={() => onChange(null)} style={styles.ghost} accessibilityLabel="Supprimer le vocal">
            <Icon.Close size={16} />
            <Text style={styles.ghostText}>Supprimer</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (size === 'compact') {
    return rec.recording ? (
      <View style={styles.compactRec}>
        <View style={styles.dot} />
        <Text style={styles.time}>{fmt(rec.seconds)}</Text>
        <Levels levels={rec.levels} height={26} />
        <Pressable onPress={() => rec.cancel()} accessibilityLabel="Annuler" style={styles.iconBtn}>
          <Icon.Close size={20} />
        </Pressable>
        <Pressable onPress={finish} accessibilityLabel="Terminer le vocal" style={[styles.iconBtn, styles.stopBtn]}>
          <Icon.Check size={20} />
        </Pressable>
      </View>
    ) : (
      <Pressable onPress={startRec} accessibilityLabel="Enregistrer un vocal" style={styles.micSmall}>
        <LinearGradient colors={['#FF7A1A', '#FF3D8B', '#8B5CF6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <Icon.Mic size={22} />
      </Pressable>
    );
  }

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={styles.levelsRow}>
        <Levels levels={rec.recording ? rec.levels.slice(-14) : []} height={46} warm />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={rec.recording ? 'Arrêter l’enregistrement' : 'Enregistrer un vocal'}
          onPress={rec.recording ? finish : startRec}
          style={({ pressed }) => [styles.bigWrap, pressed && { transform: [{ scale: 0.96 }] }]}>
          <Animated.View style={[styles.bigHalo, halo]}>
            <LinearGradient colors={gradient.pulse} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <View style={styles.big}>
            <LinearGradient colors={rec.recording ? ['#FF7A1A', '#FF3D8B', '#8B5CF6'] : ['#3A1F4E', '#1A1030']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            {rec.recording ? <View style={styles.stopSquare} /> : <Icon.Mic size={40} />}
          </View>
        </Pressable>
        <Levels levels={rec.recording ? rec.levels.slice(-14).reverse() : []} height={46} />
      </View>
      <Text style={styles.hint}>{rec.recording ? `${fmt(rec.seconds)} / ${fmt(rec.maxSeconds)}  ·  touche pour arrêter` : 'Touche le micro pour parler'}</Text>
      {err ? <Text style={styles.err}>{err}</Text> : null}
    </View>
  );
}

function Levels({ levels, height, warm }: { levels: number[]; height: number; warm?: boolean }) {
  const bars = levels.length ? levels : Array.from({ length: 14 }, () => 0.08);
  return (
    <View style={[styles.levels, { height }]}>
      {bars.map((v, i) => (
        <View key={i} style={{ width: 3.5, height: Math.max(3, v * height), borderRadius: 2, overflow: 'hidden', backgroundColor: levels.length ? undefined : 'rgba(255,255,255,0.18)' }}>
          {levels.length ? <LinearGradient colors={warm ? gradient.warm : gradient.cool} style={StyleSheet.absoluteFill} /> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  ghost: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.07)' },
  ghostText: { fontFamily: font.bodySemi, fontSize: 13, color: color.text },
  compactRec: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingLeft: 14, paddingRight: 4, borderRadius: 26, backgroundColor: 'rgba(229,51,42,0.12)' },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#E5332A' },
  time: { fontFamily: font.bodySemi, fontSize: 14, color: color.text, fontVariant: ['tabular-nums'], width: 38 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  stopBtn: { backgroundColor: color.orange },
  micSmall: { width: 52, height: 52, borderRadius: 26, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  levelsRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  levels: { flexDirection: 'row', alignItems: 'center', gap: 4, minWidth: 60, flex: 1, justifyContent: 'center' },
  bigWrap: { width: 140, height: 140, alignItems: 'center', justifyContent: 'center' },
  bigHalo: { position: 'absolute', width: 132, height: 132, borderRadius: 66, overflow: 'hidden' },
  big: { width: 116, height: 116, borderRadius: 58, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,200,160,0.85)' },
  stopSquare: { width: 30, height: 30, borderRadius: 7, backgroundColor: '#fff' },
  hint: { fontFamily: font.bodySemi, fontSize: 14, color: color.textSoft, marginTop: 10, fontVariant: ['tabular-nums'] },
  transcript: { fontFamily: font.body, fontSize: 13, color: color.textSoft, fontStyle: 'italic', paddingHorizontal: 4 },
  err: { fontFamily: font.bodyMedium, fontSize: 13, color: '#FF8A7A', marginTop: 6, textAlign: 'center' },
});
