import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { Backdrop } from '@/components/ui/screen';
import { listConversations, type Conversation } from '@/lib/messages';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { color, font, type } from '@/theme/tokens';
import { Header } from './notifications';

const when = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  return d.toDateString() === today.toDateString() ? d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};

/** Private conversations (people who follow each other), kept live. */
export default function Messages() {
  const insets = useSafeAreaInsets();
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const [list, setList] = useState<Conversation[] | null>(null);

  const load = useCallback(() => {
    listConversations(me).then(setList).catch(() => setList([]));
  }, [me]);
  useFocusEffect(load);
  useEffect(() => {
    const ch = supabase.channel('pulse-inbox-' + me).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pulse_messages' }, load).subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [me, load]);

  return (
    <Backdrop>
      <FlatList
        data={list ?? []}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 40, maxWidth: 640, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={<Header title="Messages" />}
        ListEmptyComponent={
          list ? (
            <View style={{ alignItems: 'center', gap: 10, marginTop: 30 }}>
              <Icon.Message size={36} color={color.textMute} />
              <Text style={styles.empty}>Pas encore de conversation. Ouvre le profil d’un pote que tu suis (et qui te suit) puis touche « Message ».</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item: c }) => (
          <Pressable onPress={() => router.push({ pathname: '/chat/[id]', params: { id: c.id } })} style={styles.row}>
            <Avatar user={c.other} size={50} />
            <View style={{ flex: 1 }}>
              <Text style={type.name}>{c.other.name}</Text>
              <Text style={[type.small, c.unread && { color: color.text, fontFamily: font.bodySemi }]} numberOfLines={1}>
                {c.last ? `${c.last.mine ? 'Toi : ' : ''}${c.last.text}` : 'Dis bonjour 👋'}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Text style={type.tiny}>{when(c.lastAt)}</Text>
              {c.unread ? <View style={styles.unread} /> : null}
            </View>
          </Pressable>
        )}
      />
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  unread: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.pink },
  empty: { color: color.textMute, fontFamily: font.body, fontSize: 14, textAlign: 'center', lineHeight: 20, paddingHorizontal: 20 },
});
