import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { Backdrop, Column } from '@/components/ui/screen';
import { users as u } from '@/data/mock';
import { color, font, type } from '@/theme/tokens';

const ITEMS = [
  { who: u.lea, what: 'a répondu en vocal à ta question du jour', when: '5 min' },
  { who: u.matthis, what: 'a lancé un salon dans BTP & Chantier', when: '22 min' },
  { who: u.tom, what: 'a donné une flamme à ta photo', when: '1 h' },
  { who: u.eva, what: "t'invite au défi Run 7 jours", when: '3 h' },
];

export default function Notifications() {
  const insets = useSafeAreaInsets();
  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 16, paddingBottom: 40 }}>
        <Column>
          <Header title="Notifications" />
          {ITEMS.map((n) => (
            <View key={n.what} style={styles.row}>
              <Avatar user={n.who} size={44} />
              <Text style={[type.body, { flex: 1 }]}>
                <Text style={{ fontFamily: font.bodySemi }}>{n.who.name} </Text>
                {n.what}
              </Text>
              <Text style={type.tiny}>{n.when}</Text>
            </View>
          ))}
          <Text style={styles.note}>Notifications d’exemple. Les vraies notifications arrivent avec le serveur.</Text>
        </Column>
      </ScrollView>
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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  note: { color: color.textMute, fontFamily: font.body, fontSize: 12, textAlign: 'center', marginTop: 20 },
});
