import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { fmt, usePlayer, useTrackProgress, type Track } from '@/audio/player';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { Waveform } from '@/components/ui/waveform';
import { color, font, gradient, radius } from '@/theme/tokens';

/**
 * Inline voice player: gradient play button, real waveform you can tap to seek,
 * time left, and an optional transcript.
 */
export function VoicePlayer({ track, compact }: { track: Track; compact?: boolean }) {
  const { toggle, seek } = usePlayer();
  const { playing, progress, position, current } = useTrackProgress(track.id);
  const [showText, setShowText] = useState(false);
  const [w, setW] = useState(1);
  const remaining = current ? track.voice.duration - position : track.voice.duration;

  const onSeek = (e: GestureResponderEvent) => {
    if (!current) {
      toggle(track);
      return;
    }
    seek(e.nativeEvent.locationX / w);
  };

  return (
    <View>
      <View style={[styles.bar, compact && styles.barCompact]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={playing ? 'Mettre en pause' : `Écouter le vocal de ${track.author.name}`}
          onPress={() => {
            tap();
            toggle(track);
          }}
          style={({ pressed }) => [styles.play, pressed && { transform: [{ scale: 0.92 }] }]}>
          <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          {playing ? <Icon.Pause size={16} /> : <Icon.Play size={16} />}
        </Pressable>
        <Pressable style={{ flex: 1 }} onPress={onSeek} onLayout={(e) => setW(e.nativeEvent.layout.width)} accessibilityLabel="Avancer dans le vocal">
          <Waveform peaks={track.voice.peaks} progress={progress} active={playing} height={compact ? 24 : 30} bars={compact ? 30 : 40} />
        </Pressable>
        <Text style={styles.time}>{fmt(remaining)}</Text>
      </View>
      {track.voice.transcript && !compact ? (
        <Pressable onPress={() => setShowText((s) => !s)} hitSlop={8} style={styles.trBtn}>
          <Text style={styles.trLabel}>{showText ? 'Masquer la transcription' : 'Lire la transcription'}</Text>
        </Pressable>
      ) : null}
      {showText ? <Text style={styles.transcript}>{track.voice.transcript}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: 6,
    paddingRight: 14,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  barCompact: { height: 44 },
  play: { width: 40, height: 40, borderRadius: 20, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  time: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSoft, fontVariant: ['tabular-nums'], minWidth: 34, textAlign: 'right' },
  trBtn: { alignSelf: 'flex-start', marginTop: 8, marginLeft: 6 },
  trLabel: { fontFamily: font.bodySemi, fontSize: 12, color: color.textMute },
  transcript: { fontFamily: font.body, fontSize: 14, lineHeight: 20, color: color.textSoft, marginTop: 6, marginHorizontal: 6, fontStyle: 'italic' },
});
