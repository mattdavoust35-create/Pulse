import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { color, font, gradient, radius } from '@/theme/tokens';

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput placeholderTextColor={color.textMute} {...props} style={[styles.input, props.style]} />
    </View>
  );
}

export function PrimaryButton({ label, onPress, busy, disabled, icon }: { label: string; onPress: () => void; busy?: boolean; disabled?: boolean; icon?: ReactNode }) {
  const off = disabled || busy;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={off} style={({ pressed }) => [styles.btn, off && { opacity: 0.5 }, pressed && { transform: [{ scale: 0.98 }] }]}>
      <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
      {busy ? <ActivityIndicator color="#fff" /> : icon}
      <Text style={styles.btnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSoft },
  input: { height: 52, borderRadius: radius.md, paddingHorizontal: 16, fontFamily: font.body, fontSize: 16, color: color.text, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  btn: { height: 54, borderRadius: radius.pill, overflow: 'hidden', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  btnText: { fontFamily: font.bodySemi, fontSize: 16, color: '#fff' },
});
