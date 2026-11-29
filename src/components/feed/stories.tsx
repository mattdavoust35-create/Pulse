import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/toast';
import type { User } from '@/data/types';
import { color, font } from '@/theme/tokens';

export function Stories({ people }: { people: User[] }) {
  const toast = useToast();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <Pressable style={styles.item} onPress={() => toast('Stories photo, vidéo et vocal : phase 2')} accessibilityLabel="Ajouter une story">
        <View style={styles.add}>
          <LinearGradient colors={['rgba(255,178,63,0.25)', 'rgba(139,92,246,0.25)']} style={StyleSheet.absoluteFill} />
          <Icon.Plus size={26} />
        </View>
        <Text style={styles.label}>Story</Text>
      </Pressable>
      {people.map((p, i) => (
        <Pressable key={p.id} style={styles.item} onPress={() => toast('Lecture des stories : phase 2')} accessibilityLabel={`Story de ${p.name}`}>
          <Avatar user={p} size={66} ring={i < 4 ? 'story' : 'seen'} />
          <Text style={styles.label} numberOfLines={1}>
            {p.name.split(' ')[0]}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, gap: 14 },
  item: { alignItems: 'center', width: 68, gap: 6 },
  add: { width: 66, height: 66, borderRadius: 33, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)', borderStyle: 'dashed' },
  label: { fontFamily: font.bodyMedium, fontSize: 12, color: color.textSoft },
});
