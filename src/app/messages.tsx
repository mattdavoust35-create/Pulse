import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { Backdrop, Column } from '@/components/ui/screen';
import { users as u } from '@/data/mock';
import { color, font, type } from '@/theme/tokens';
import { Header } from './notifications';

const THREADS = [
  { who: u.lea, last: 'Message vocal · 0:24', voice: true, when: '12:40', unread: true },
  { who: u.kevin, last: 'Tu viens au roulage dimanche ?', when: '10:02', unread: true },
  { who: u.sami, last: 'Message vocal · 0:09', voice: true, when: 'Hier' },
];

export default function Messages() {
  const insets = useSafeAreaInsets();
  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 40 }}>
        <Column>
          <Header title="Messages" />
          {THREADS.map((t) => (
            <View key={t.who.id} style={styles.row}>
              <Avatar user={t.who} size={50} />
              <View style={{ flex: 1 }}>
                <Text style={type.name}>{t.who.name}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  {t.voice ? <Icon.Mic size={13} color={color.orange} /> : null}
                  <Text style={[type.small, t.unread && { color: color.text }]} numberOfLines={1}>
                    {t.last}
                  </Text>
                </View>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 6 }}>
                <Text style={type.tiny}>{t.when}</Text>
                {t.unread ? <View style={styles.unread} /> : null}
              </View>
            </View>
          ))}
          <Text style={styles.note}>Conversations d’exemple. La messagerie écrite et vocale arrive en phase 2.</Text>
        </Column>
      </ScrollView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  unread: { width: 9, height: 9, borderRadius: 5, backgroundColor: color.pink },
  note: { color: color.textMute, fontFamily: font.body, fontSize: 12, textAlign: 'center', marginTop: 20 },
});
