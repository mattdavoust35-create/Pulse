import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { useSession } from '@/lib/session';
import { fetchStoryGroups, type StoryGroup } from '@/lib/stories';
import { color, font } from '@/theme/tokens';

/** Real stories of the last 24 h: yours first, then people you follow (unseen ones lit). */
export function Stories() {
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const [groups, setGroups] = useState<StoryGroup[]>([]);
  useFocusEffect(
    useCallback(() => {
      if (me) fetchStoryGroups(me).then(setGroups).catch(() => {});
    }, [me]),
  );
  const mine = groups.find((g) => g.mine);
  const others = groups.filter((g) => !g.mine);

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <Pressable style={styles.item} onPress={() => router.push(mine ? { pathname: '/story/[userId]', params: { userId: me } } : '/story-new')} accessibilityLabel={mine ? 'Voir ta story' : 'Ajouter une story'}>
        {mine ? (
          <View>
            <Avatar user={mine.user} size={66} ring="story" />
            <Pressable onPress={() => router.push('/story-new')} style={styles.plus} accessibilityLabel="Ajouter une story">
              <Icon.Plus size={14} />
            </Pressable>
          </View>
        ) : (
          <View style={styles.add}>
            <LinearGradient colors={['rgba(255,178,63,0.25)', 'rgba(139,92,246,0.25)']} style={StyleSheet.absoluteFill} />
            <Icon.Plus size={26} />
          </View>
        )}
        <Text style={styles.label}>{mine ? 'Ta story' : 'Story'}</Text>
      </Pressable>
      {others.map((g) => (
        <Pressable key={g.userId} style={styles.item} onPress={() => router.push({ pathname: '/story/[userId]', params: { userId: g.userId } })} accessibilityLabel={`Story de ${g.user.name}`}>
          <Avatar user={g.user} size={66} ring={g.allSeen ? 'seen' : 'story'} />
          <Text style={styles.label} numberOfLines={1}>
            {g.user.name.split(' ')[0]}
          </Text>
        </Pressable>
      ))}
      {!others.length ? <Text style={styles.hint}>Les stories des gens que tu suis apparaîtront ici pendant 24 h.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, gap: 14, alignItems: 'flex-start' },
  item: { alignItems: 'center', width: 68, gap: 6 },
  add: { width: 66, height: 66, borderRadius: 33, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)', borderStyle: 'dashed' },
  plus: { position: 'absolute', right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: color.bg },
  label: { fontFamily: font.bodyMedium, fontSize: 12, color: color.textSoft },
  hint: { width: 190, fontFamily: font.body, fontSize: 12, color: color.textMute, marginTop: 14 },
});
