import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icons';
import { Pills, tap } from '@/components/ui/pills';
import { Backdrop, Column } from '@/components/ui/screen';
import { Soon } from '@/components/ui/soon';
import { color, font, radius, TAB_BAR_SPACE, type } from '@/theme/tokens';

const COMMUNITIES = [
  { name: 'BTP & Chantier', members: '2,4 k', colors: ['#FF9A3D', '#7A2E12'] },
  { name: 'Pêche', members: '1,9 k', colors: ['#FFB23F', '#3B1C5A'] },
  { name: 'Moto & GP', members: '3,8 k', colors: ['#5B8CFF', '#24124A'] },
  { name: 'Sport & Fitness', members: '5,1 k', colors: ['#3DDC97', '#14324A'] },
  { name: 'Tech & IA', members: '4,7 k', colors: ['#8B5CF6', '#1A1040'] },
  { name: 'Entrepreneuriat', members: '3,2 k', colors: ['#FF3D8B', '#3A1030'] },
  { name: 'Cuisine', members: '2,8 k', colors: ['#FF5E3A', '#3A1A10'] },
  { name: 'Musique', members: '6,0 k', colors: ['#C04CFD', '#2A0E3A'] },
] as const;

type Tab = 'trends' | 'near' | 'passions';

export default function Discover() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('trends');
  const [joined, setJoined] = useState<string[]>(['BTP & Chantier']);
  return (
    <Backdrop hue="cool">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }} showsVerticalScrollIndicator={false}>
        <Column>
          <View style={styles.head}>
            <Text style={type.title}>Découvrir</Text>
            <View style={styles.search}>
              <Icon.Search size={20} color={color.textMute} />
              <Text style={styles.searchText}>Personnes, passions, lieux…</Text>
              <Soon phase={3} />
            </View>
          </View>
          <Pills
            items={[
              { key: 'trends', label: 'Tendances', icon: <Icon.Flame size={15} color={color.orange} /> },
              { key: 'near', label: 'Proche', icon: <Icon.Pin size={15} color={color.textSoft} /> },
              { key: 'passions', label: 'Passions', icon: <Icon.Heart size={15} color={color.pink} /> },
            ]}
            value={tab}
            onChange={setTab}
          />
          <View style={styles.grid}>
            {COMMUNITIES.map((c) => {
              const on = joined.includes(c.name);
              return (
                <View key={c.name} style={styles.cell}>
                  <View style={styles.card}>
                    <LinearGradient colors={c.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                    <LinearGradient colors={['rgba(7,8,15,0)', 'rgba(7,8,15,0.75)']} style={StyleSheet.absoluteFill} />
                    <Text style={styles.cName}>{c.name}</Text>
                    <Text style={styles.cMeta}>{c.members} membres</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={on ? `Quitter ${c.name}` : `Rejoindre ${c.name}`}
                      onPress={() => {
                        tap();
                        setJoined((j) => (on ? j.filter((x) => x !== c.name) : [...j, c.name]));
                      }}
                      style={[styles.join, on && styles.joined]}>
                      <Text style={styles.joinText}>{on ? 'Membre' : 'Rejoindre'}</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
          <Text style={styles.note}>Communautés d’exemple. Les vrais fils, salons et événements de chaque communauté arrivent en phase 3.</Text>
        </Column>
      </ScrollView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, gap: 14, marginBottom: 14 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: radius.pill, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  searchText: { flex: 1, fontFamily: font.body, fontSize: 15, color: color.textMute },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 10, marginTop: 16 },
  cell: { width: '50%', padding: 6 },
  card: { height: 168, borderRadius: radius.md, overflow: 'hidden', padding: 14, justifyContent: 'flex-end', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  cName: { fontFamily: font.display, fontSize: 17, color: '#fff', letterSpacing: -0.3 },
  cMeta: { fontFamily: font.bodyMedium, fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  join: { marginTop: 10, alignSelf: 'flex-start', height: 32, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: color.orange },
  joined: { backgroundColor: 'rgba(255,255,255,0.18)' },
  joinText: { fontFamily: font.bodySemi, fontSize: 13, color: '#fff' },
  note: { color: color.textMute, fontFamily: font.body, fontSize: 12, textAlign: 'center', paddingHorizontal: 24, marginTop: 14 },
});
