import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { Backdrop, Column } from '@/components/ui/screen';
import { useToast } from '@/components/ui/toast';
import { users as u } from '@/data/mock';
import { color, font, gradient, radius, TAB_BAR_SPACE, type } from '@/theme/tokens';

const ROOMS = [
  { title: 'Debrief du GP : qui gagne le titre ?', community: 'Moto & GP', live: true, listeners: 342, speakers: [u.kevin, u.lea, u.tom], speaking: 0 },
  { title: 'Chantier : vos pires galères de la semaine', community: 'BTP & Chantier', live: true, listeners: 88, speakers: [u.matthis, u.sami], speaking: 1 },
  { title: 'Lancer sa boîte à 20 ans, retours d’expérience', community: 'Entrepreneuriat', live: false, when: 'Ce soir, 21 h', listeners: 0, speakers: [u.ines, u.eva], speaking: -1 },
];

export default function Rooms() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  return (
    <Backdrop>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom, paddingHorizontal: 16 }} showsVerticalScrollIndicator={false}>
        <Column>
          <Text style={type.title}>Espaces vocaux</Text>
          <Text style={[type.small, { marginTop: 6, marginBottom: 18 }]}>Des pièces où l’on parle pour de vrai. Entre, écoute, lève la main.</Text>
          {ROOMS.map((r) => (
            <Glass key={r.title} style={[styles.card, r.live && { borderColor: 'rgba(255,61,139,0.35)' }]}>
              <View style={styles.row}>
                {r.live ? (
                  <View style={styles.live}>
                    <View style={styles.dot} />
                    <Text style={styles.liveText}>EN DIRECT</Text>
                  </View>
                ) : (
                  <View style={[styles.live, { backgroundColor: 'rgba(255,255,255,0.1)' }]}>
                    <Text style={styles.liveText}>{r.when}</Text>
                  </View>
                )}
                <Text style={type.tiny}>{r.community}</Text>
              </View>
              <Text style={[type.h2, { marginTop: 12 }]}>{r.title}</Text>
              <View style={styles.speakers}>
                {r.speakers.map((s, i) => (
                  <View key={s.id} style={{ alignItems: 'center', gap: 6 }}>
                    <Avatar user={s} size={56} ring={r.live ? 'story' : 'seen'} speaking={i === r.speaking} />
                    <Text style={type.tiny}>{s.name.split(' ')[0]}</Text>
                  </View>
                ))}
              </View>
              <View style={[styles.row, { marginTop: 16 }]}>
                <Text style={type.small}>{r.live ? `${r.listeners} auditeurs` : 'Programmé'}</Text>
                <Pressable onPress={() => toast(r.live ? 'Audio en temps réel : phase 4 (serveur LiveKit)' : 'Rappels de salon : phase 4')} style={styles.btn}>
                  <LinearGradient colors={r.live ? gradient.cool : ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.08)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
                  <Icon.Headphones size={17} />
                  <Text style={styles.btnText}>{r.live ? 'Entrer' : 'Me prévenir'}</Text>
                </Pressable>
              </View>
            </Glass>
          ))}
          <Text style={styles.note}>Salons d’exemple. Le direct audio demande un serveur temps réel, prévu en phase 4.</Text>
        </Column>
      </ScrollView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  live: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.live, paddingHorizontal: 10, height: 24, borderRadius: radius.pill },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#fff' },
  liveText: { fontFamily: font.bodySemi, fontSize: 11, color: '#fff', letterSpacing: 0.5 },
  speakers: { flexDirection: 'row', gap: 18, marginTop: 16 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 7, height: 42, paddingHorizontal: 18, borderRadius: radius.pill, overflow: 'hidden' },
  btnText: { fontFamily: font.bodySemi, fontSize: 14, color: '#fff' },
  note: { color: color.textMute, fontFamily: font.body, fontSize: 12, textAlign: 'center', marginTop: 4 },
});
