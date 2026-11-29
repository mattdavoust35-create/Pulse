import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PostCard } from '@/components/feed/post-card';
import { Stories } from '@/components/feed/stories';
import { Icon } from '@/components/ui/icons';
import { Wordmark } from '@/components/ui/logo';
import { Pills } from '@/components/ui/pills';
import { Backdrop, Column } from '@/components/ui/screen';
import { PostSkeleton } from '@/components/ui/skeleton';
import { posts, stories } from '@/data/mock';
import type { FeedKey } from '@/data/types';
import { color, font, TAB_BAR_SPACE } from '@/theme/tokens';

const FEEDS: { key: FeedKey; label: string }[] = [
  { key: 'foryou', label: 'Pour toi' },
  { key: 'following', label: 'Abonnements' },
  { key: 'nearby', label: 'À proximité' },
  { key: 'passions', label: 'Mes passions' },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  const [feed, setFeed] = useState<FeedKey>('foryou');
  const [loadedFeed, setLoadedFeed] = useState<FeedKey | null>(null);
  const loading = loadedFeed !== feed;

  // Sample data loads instantly; this short delay only stands in for the network
  // so the skeleton loaders can be seen. It goes away with the real backend.
  useEffect(() => {
    const t = setTimeout(() => setLoadedFeed(feed), 650);
    return () => clearTimeout(t);
  }, [feed]);

  const list = useMemo(() => posts.filter((p) => p.feeds.includes(feed)), [feed]);

  const header = (
    <Column>
      <View style={[styles.top, { paddingTop: insets.top + 8 }]}>
        <Wordmark />
        <View style={styles.topBtns}>
          <IconBtn label="Notifications" dot onPress={() => router.push('/notifications')}>
            <Icon.Bell size={22} />
          </IconBtn>
          <IconBtn label="Messages" dot onPress={() => router.push('/messages')}>
            <Icon.Message size={22} />
          </IconBtn>
        </View>
      </View>
      <Pills items={FEEDS} value={feed} onChange={setFeed} />
      <View style={{ height: 16 }} />
      <Stories people={stories} />
      <View style={{ height: 18 }} />
    </Column>
  );

  return (
    <Backdrop>
      <FlatList
        data={loading ? [] : list}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          loading ? (
            <Column>
              <View style={styles.pad}>
                <PostSkeleton />
                <PostSkeleton media={false} />
              </View>
            </Column>
          ) : (
            <Text style={styles.empty}>Rien ici pour le moment.</Text>
          )
        }
        renderItem={({ item, index }) => (
          <Column>
            <Animated.View entering={FadeInDown.delay(index * 60).duration(320)} style={styles.pad}>
              <PostCard post={item} />
            </Animated.View>
          </Column>
        )}
        ListFooterComponent={
          !loading ? (
            <Column>
              <Text style={styles.sample}>Comptes et publications d’exemple. Les voix des vocaux sont synthétiques.</Text>
            </Column>
          ) : undefined
        }
        contentContainerStyle={{ paddingBottom: TAB_BAR_SPACE + insets.bottom }}
        showsVerticalScrollIndicator={false}
      />
    </Backdrop>
  );
}

function IconBtn({ children, label, onPress, dot }: { children: React.ReactNode; label: string; onPress: () => void; dot?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}>
      {children}
      {dot ? <View style={styles.badgeDot} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 14 },
  topBtns: { flexDirection: 'row', gap: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  badgeDot: { position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: color.pink, borderWidth: 1.5, borderColor: color.bg },
  pad: { paddingHorizontal: 16 },
  empty: { color: color.textMute, textAlign: 'center', marginTop: 40, fontFamily: font.body },
  sample: { color: color.textMute, fontFamily: font.body, fontSize: 12, textAlign: 'center', paddingHorizontal: 24, marginTop: 4 },
});
