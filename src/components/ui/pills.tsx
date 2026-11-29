import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { color, font, gradient, radius } from '@/theme/tokens';

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

type Item<K extends string> = { key: K; label: string; icon?: ReactNode };

/** Horizontal filter pills. The active one gets a soft gradient fill and a glowing edge. */
export function Pills<K extends string>({ items, value, onChange }: { items: Item<K>[]; value: K; onChange: (k: K) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {items.map((it) => {
        const on = it.key === value;
        return (
          <Pressable
            key={it.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => {
              tap();
              onChange(it.key);
            }}
            style={({ pressed }) => [styles.pill, on && styles.pillOn, pressed && { opacity: 0.75 }]}>
            {on ? <LinearGradient colors={gradient.chip} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} /> : null}
            <View style={styles.inner}>
              {it.icon}
              <Text style={[styles.label, on && styles.labelOn]}>{it.label}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 16 },
  pill: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: radius.pill,
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  pillOn: { borderColor: 'rgba(255,140,90,0.55)' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { fontFamily: font.bodySemi, fontSize: 14, color: color.textSoft },
  labelOn: { color: color.text },
});
