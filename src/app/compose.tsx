import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { tap } from '@/components/ui/pills';
import { Soon } from '@/components/ui/soon';
import { useToast } from '@/components/ui/toast';
import { color, font, gradient, type } from '@/theme/tokens';

const KINDS = [
  { key: 'photo', label: 'Photo', icon: 'Camera', phase: 2 },
  { key: 'video', label: 'Vidéo', icon: 'Video', phase: 2 },
  { key: 'voice', label: 'Vocal', icon: 'Mic', phase: 2, hero: true },
  { key: 'text', label: 'Texte', icon: 'Text', phase: 2 },
  { key: 'live', label: 'Live', icon: 'Live', phase: 4 },
  { key: 'poll', label: 'Sondage', icon: 'Poll', phase: 2 },
] as const;

/** Immersive creation hub opened by the centre button. The flows behind each tile arrive in phase 2. */
export default function Create() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const wave = useSharedValue(0);
  useEffect(() => {
    wave.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [wave]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.4 + wave.value * 0.4, transform: [{ scale: 0.92 + wave.value * 0.16 }] }));

  return (
    <View style={styles.root}>
      <LinearGradient colors={['rgba(20,12,40,0.97)', 'rgba(7,8,15,0.99)']} style={StyleSheet.absoluteFill} />
      <Animated.View style={[styles.orb, glow]} pointerEvents="none">
        <LinearGradient colors={['rgba(139,92,246,0.55)', 'rgba(255,61,139,0.25)', 'rgba(7,8,15,0)']} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={StyleSheet.absoluteFill} />
      </Animated.View>

      <View style={[styles.top, { paddingTop: insets.top + 10 }]}>
        <Pressable accessibilityLabel="Fermer" onPress={() => router.back()} style={styles.close}>
          <Icon.Close size={22} />
        </Pressable>
        <Text style={type.h2}>Créer un Pulse</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.grid}>
        {KINDS.map((k, i) => {
          const I = Icon[k.icon];
          return (
            <Animated.View key={k.key} entering={FadeInDown.delay(60 + i * 50).duration(300)} style={styles.cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={k.label}
                onPress={() => {
                  tap();
                  toast(`${k.label} : arrive en phase ${k.phase}`);
                }}
                style={({ pressed }) => [{ alignItems: 'center', gap: 8 }, pressed && { transform: [{ scale: 0.95 }] }]}>
                <Glass strong style={[styles.tile, 'hero' in k && styles.tileHero]}>
                  {'hero' in k ? <LinearGradient colors={['rgba(255,122,26,0.35)', 'rgba(139,92,246,0.35)']} style={StyleSheet.absoluteFill} /> : null}
                  <View style={styles.tileIn}>
                    <I size={28} color={'hero' in k ? '#fff' : color.text} />
                  </View>
                </Glass>
                <Text style={styles.label}>{k.label}</Text>
                <Soon phase={k.phase} />
              </Pressable>
            </Animated.View>
          );
        })}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 28 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Enregistrer un vocal"
          onPress={() => toast('Studio vocal avec ton vrai micro : phase 2')}
          style={({ pressed }) => [styles.micWrap, pressed && { transform: [{ scale: 0.95 }] }]}>
          <Animated.View style={[styles.micGlow, glow]}>
            <LinearGradient colors={gradient.pulse} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          </Animated.View>
          <View style={styles.mic}>
            <LinearGradient colors={['#3A1F4E', '#1A1030']} style={StyleSheet.absoluteFill} />
            <Icon.Mic size={40} />
          </View>
        </Pressable>
        <Text style={[type.small, { marginTop: 16 }]}>Maintiens pour parler</Text>
        <Text style={[type.tiny, { marginTop: 4 }]}>L’enregistrement arrive en phase 2</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  orb: { position: 'absolute', alignSelf: 'center', top: '42%', width: 420, height: 420, borderRadius: 210, overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  close: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', rowGap: 18, marginTop: 34, paddingHorizontal: 16, maxWidth: 460, alignSelf: 'center' },
  cell: { width: '33.3%', alignItems: 'center' },
  tile: { width: 76, height: 76, borderRadius: 38 },
  tileHero: { borderColor: 'rgba(255,140,90,0.7)', borderWidth: 1.5 },
  tileIn: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
  bottom: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  micWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center' },
  micGlow: { position: 'absolute', width: 140, height: 140, borderRadius: 70, overflow: 'hidden' },
  mic: { width: 124, height: 124, borderRadius: 62, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: 'rgba(255,190,140,0.8)' },
});
