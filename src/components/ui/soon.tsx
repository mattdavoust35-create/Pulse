import { StyleSheet, Text, View } from 'react-native';

import { color, font, radius } from '@/theme/tokens';

/** Small honest label for anything designed but not built yet. */
export function Soon({ phase }: { phase: number }) {
  return (
    <View style={styles.tag}>
      <Text style={styles.text}>Phase {phase}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: { paddingHorizontal: 8, height: 20, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.08)', justifyContent: 'center', alignSelf: 'center' },
  text: { fontFamily: font.bodySemi, fontSize: 10.5, color: color.textSoft },
});
