import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { APP_NAME, color, font, gradient } from '@/theme/tokens';

/** Pulse mark: a "P" whose stem turns into a sound wave. */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Defs>
        <LinearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
          {gradient.pulse.map((c, i) => (
            <Stop key={c} offset={i / (gradient.pulse.length - 1)} stopColor={c} />
          ))}
        </LinearGradient>
      </Defs>
      <Path d="M16 42V10h11a10 10 0 0 1 0 20h-6" stroke="url(#lg)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M7 24v6M11 20v14M25 22v8M29 19v13" stroke="url(#lg)" strokeWidth={3} strokeLinecap="round" />
    </Svg>
  );
}

export function Wordmark() {
  return (
    <View style={styles.row}>
      <LogoMark />
      <Text style={styles.word}>{APP_NAME}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  word: { fontFamily: font.display, fontSize: 24, color: color.text, letterSpacing: -0.8 },
});
