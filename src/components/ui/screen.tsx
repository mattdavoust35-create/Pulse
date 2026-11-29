import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { color } from '@/theme/tokens';

/** Screen backdrop: deep blue-black with two faint colour lights, so glass has something to frost. */
export function Backdrop({ children, hue = 'warm' }: { children: ReactNode; hue?: 'warm' | 'cool' }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <LinearGradient
        colors={hue === 'warm' ? ['rgba(139,92,246,0.22)', 'rgba(7,8,15,0)'] : ['rgba(255,61,139,0.18)', 'rgba(7,8,15,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.6, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient colors={['rgba(7,8,15,0)', 'rgba(255,106,43,0.10)']} start={{ x: 0.3, y: 0.5 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

/** Centred column so the app reads well on a tablet or a desktop browser too. */
export function Column({ children }: { children: ReactNode }) {
  return <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center' }}>{children}</View>;
}
