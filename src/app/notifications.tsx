import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { Backdrop } from '@/components/ui/screen';
import { useNotifications, type Notif } from '@/lib/notifications';
import { color, font, type } from '@/theme/tokens';

const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'maintenant' : m < 60 ? `${m} min` : m < 1440 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} j`;
};
const WHAT: Record<Notif['kind'], string> = {
  flame: 'a donné une flamme à ton Pulse',
  comment: 'a commenté ton Pulse',
  reply: 'a répondu à ton commentaire',
  echo: 'a laissé un écho sur ton Pulse',
  follow: 's’est abonné à toi',
  vote: 'a voté à ton sondage',
  mirror: 'a répondu à ton Pulse par un Miroir',
};

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const { items, markAllRead } = useNotifications();
  // everything visible is considered read once the screen has been opened
  useFocusEffect(
    useCallback(() => {
      const t = setTimeout(markAllRead, 1200);
      return () => clearTimeout(t);
    }, [markAllRead]),
  );

  const open = (n: Notif) => {
    if (n.postId) router.push({ pathname: '/post/[id]', params: { id: n.postId } });
    else router.push({ pathname: '/u/[handle]', params: { handle: n.actorHandle } });
  };

  return (
    <Backdrop>
      <FlatList
        data={items}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 40, maxWidth: 640, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={
          <View style={styles.head}>
            <Pressable accessibilityLabel="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
              <Icon.Share size={20} color={color.text} />
            </Pressable>
            <Text style={type.h2}>Notifications</Text>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>Rien pour l’instant. Quand quelqu’un réagit à tes Pulses ou s’abonne à toi, ça arrive ici, en direct.</Text>}
        renderItem={({ item: n }) => (
          <Pressable onPress={() => open(n)} style={[styles.row, !n.read && styles.unread]}>
            <Avatar user={n.actor} size={44} />
            <View style={{ flex: 1 }}>
              <Text style={type.body}>
                <Text style={{ fontFamily: font.bodySemi }}>{n.actor.name} </Text>
                {WHAT[n.kind]}
              </Text>
              {n.postText ? <Text style={type.small} numberOfLines={1}>« {n.postText} »</Text> : null}
            </View>
            <Text style={type.tiny}>{ago(n.createdAt)}</Text>
          </Pressable>
        )}
      />
    </Backdrop>
  );
}

export function Header({ title }: { title: string }) {
  return (
    <View style={styles.head}>
      <Pressable accessibilityLabel="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.back}>
        <Icon.Share size={20} color={color.text} />
      </Pressable>
      <Text style={type.h2}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', transform: [{ scaleX: -1 }] },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 8, borderRadius: 14 },
  unread: { backgroundColor: 'rgba(255,122,26,0.08)' },
  empty: { color: color.textMute, fontFamily: font.body, fontSize: 14, textAlign: 'center', marginTop: 30, lineHeight: 20 },
});
