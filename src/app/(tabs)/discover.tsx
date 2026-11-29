import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChallengeCard } from '@/components/discover/challenge-card';
import { Constellation } from '@/components/discover/constellation';
import { Avatar } from '@/components/ui/avatar';
import { Field, PrimaryButton } from '@/components/ui/field';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { Pills, tap } from '@/components/ui/pills';
import { Backdrop, Column } from '@/components/ui/screen';
import { useToast } from '@/components/ui/toast';
import {
  checkIn,
  createCommunity,
  fetchConstellation,
  joinCommunity,
  joinWithCode,
  leaveCommunity,
  listChallenges,
  listCommunities,
  search,
  setChallenge,
  type Challenge,
  type Community,
  type Constellation as ConstellationData,
  type SearchResults,
} from '@/lib/communities';
import { useSession } from '@/lib/session';
import { color, font, radius, TAB_BAR_SPACE, type } from '@/theme/tokens';

type Tab = 'universe' | 'communities' | 'challenges';

export default function Discover() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const [tab, setTab] = useState<Tab>('universe');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<SearchResults | null>(null);
  const [universe, setUniverse] = useState<ConstellationData | null>(null);
  const [communities, setCommunities] = useState<Community[] | null>(null);
  const [challenges, setChallenges] = useState<Challenge[] | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(() => {
    fetchConstellation().then(setUniverse).catch(() => setUniverse({ nodes: [], edges: [] }));
    listCommunities(me).then(setCommunities).catch(() => setCommunities([]));
    listChallenges(me).then(setChallenges).catch(() => setChallenges([]));
  }, [me]);
  useFocusEffect(load);

  // search as you type (short pause so we do not query on every key)
  useEffect(() => {
    if (q.trim().length < 2) return;
    const t = setTimeout(() => search(q, me).then(setResults).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [q, me]);
  const searching = q.trim().length >= 2;

  const toggleJoin = async (c: Community) => {
    tap();
    setCommunities((cs) => (cs ?? []).map((x) => (x.id === c.id ? { ...x, joined: !c.joined, members: x.members + (c.joined ? -1 : 1) } : x)));
    try {
      if (c.joined) await leaveCommunity(me, c.id);
      else await joinCommunity(me, c.id);
    } catch {
      toast('Action impossible');
      load();
    }
  };

  const challengeAction = async (c: Challenge, kind: 'join' | 'check', on: boolean) => {
    tap();
    try {
      if (kind === 'join') await setChallenge(me, c.id, on);
      else await checkIn(me, c.id, on);
      setChallenges(await listChallenges(me));
      if (kind === 'check' && on) toast('Bravo, une journée de plus');
    } catch {
      toast('Action impossible');
    }
  };

  return (
    <Backdrop hue="cool">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: TAB_BAR_SPACE + insets.bottom }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Column>
          <View style={styles.head}>
            <Text style={type.title}>Découvrir</Text>
            <View style={styles.search}>
              <Icon.Search size={20} color={color.textMute} />
              <TextInput value={q} onChangeText={setQ} placeholder="Personnes, communautés, Pulses…" placeholderTextColor={color.textMute} style={styles.searchInput} accessibilityLabel="Rechercher" autoCapitalize="none" />
              {q ? (
                <Pressable onPress={() => { setQ(''); setResults(null); }} accessibilityLabel="Effacer la recherche">
                  <Icon.Close size={18} color={color.textMute} />
                </Pressable>
              ) : null}
            </View>
          </View>

          {searching ? (
            <Results r={results} />
          ) : (
            <>
              <Pills
                items={[
                  { key: 'universe', label: 'Univers', icon: <Icon.Sparkle size={15} color={color.amber} /> },
                  { key: 'communities', label: 'Communautés', icon: <Icon.User size={15} color={color.textSoft} /> },
                  { key: 'challenges', label: 'Défis', icon: <Icon.Flame size={15} color={color.orange} /> },
                ]}
                value={tab}
                onChange={setTab}
              />
              <View style={styles.pad}>
                {tab === 'universe' ? (
                  <>
                    <Text style={[type.small, { marginTop: 14 }]}>Chaque bulle est une communauté. Plus elle vit cette semaine (publications, voix différentes, réponses), plus elle grandit. Les fils relient les communautés qui partagent des membres.</Text>
                    {universe ? <Constellation data={universe} /> : <ActivityIndicator color={color.orange} style={{ margin: 40 }} />}
                    <Text style={styles.section}>Liste des communautés</Text>
                    {(communities ?? []).map((c) => (
                      <CommunityRow key={c.id} c={c} onToggle={() => toggleJoin(c)} />
                    ))}
                  </>
                ) : tab === 'communities' ? (
                  <>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                      <Pressable onPress={() => setCreating((x) => !x)} style={styles.ghost}>
                        <Icon.Plus size={16} />
                        <Text style={styles.ghostText}>Créer une communauté</Text>
                      </Pressable>
                    </View>
                    {creating ? <CreateCommunity onDone={(slug) => { setCreating(false); load(); router.push({ pathname: '/c/[slug]', params: { slug } }); }} /> : null}
                    <JoinByCode onJoined={(slug) => { load(); router.push({ pathname: '/c/[slug]', params: { slug } }); }} />
                    <View style={styles.grid}>
                      {(communities ?? []).map((c) => (
                        <View key={c.id} style={styles.cell}>
                          <Pressable onPress={() => router.push({ pathname: '/c/[slug]', params: { slug: c.slug } })} style={styles.card}>
                            <LinearGradient colors={c.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
                            <LinearGradient colors={['rgba(7,8,15,0)', 'rgba(7,8,15,0.78)']} style={StyleSheet.absoluteFill} />
                            {c.isPrivate ? <Text style={styles.private}>Privée</Text> : null}
                            <Text style={styles.cName}>{c.name}</Text>
                            <Text style={styles.cMeta}>{c.members} membre{c.members > 1 ? 's' : ''}</Text>
                            <Pressable onPress={() => toggleJoin(c)} style={[styles.join, c.joined && styles.joined]} accessibilityLabel={c.joined ? `Quitter ${c.name}` : `Rejoindre ${c.name}`}>
                              <Text style={styles.joinText}>{c.joined ? (c.role === 'owner' ? 'Créateur' : 'Membre') : 'Rejoindre'}</Text>
                            </Pressable>
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <View style={{ marginTop: 14 }}>
                    <Text style={[type.small, { marginBottom: 14 }]}>Des défis facultatifs. Ta progression compte les jours où tu l’as fait : rater un jour ne te fait rien perdre.</Text>
                    {(challenges ?? []).map((c) => (
                      <ChallengeCard key={c.id} c={c} onJoin={(on) => challengeAction(c, 'join', on)} onCheck={(on) => challengeAction(c, 'check', on)} />
                    ))}
                  </View>
                )}
              </View>
            </>
          )}
        </Column>
      </ScrollView>
    </Backdrop>
  );
}

function CommunityRow({ c, onToggle }: { c: Community; onToggle: () => void }) {
  return (
    <Pressable onPress={() => router.push({ pathname: '/c/[slug]', params: { slug: c.slug } })} style={styles.row}>
      <LinearGradient colors={c.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dot} />
      <View style={{ flex: 1 }}>
        <Text style={type.name}>{c.name}</Text>
        <Text style={type.tiny}>{c.members} membre{c.members > 1 ? 's' : ''}{c.isPrivate ? ' · privée' : ''}</Text>
      </View>
      <Pressable onPress={onToggle} style={[styles.smallJoin, c.joined && styles.joined]}>
        <Text style={styles.joinText}>{c.joined ? 'Membre' : 'Rejoindre'}</Text>
      </Pressable>
    </Pressable>
  );
}

function Results({ r }: { r: SearchResults | null }) {
  if (!r) return <ActivityIndicator color={color.orange} style={{ margin: 30 }} />;
  const empty = !r.people.length && !r.communities.length && !r.posts.length;
  return (
    <View style={styles.pad}>
      {empty ? <Text style={[type.small, { marginTop: 10 }]}>Aucun résultat.</Text> : null}
      {r.people.length ? <Text style={styles.section}>Personnes</Text> : null}
      {r.people.map((p) => (
        <Pressable key={p.id} onPress={() => router.push({ pathname: '/u/[handle]', params: { handle: p.handle } })} style={styles.row}>
          <Avatar user={p} size={40} />
          <View>
            <Text style={type.name}>{p.name}</Text>
            <Text style={type.tiny}>@{p.handle}</Text>
          </View>
        </Pressable>
      ))}
      {r.communities.length ? <Text style={styles.section}>Communautés</Text> : null}
      {r.communities.map((c) => (
        <Pressable key={c.id} onPress={() => router.push({ pathname: '/c/[slug]', params: { slug: c.slug } })} style={styles.row}>
          <LinearGradient colors={c.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dot} />
          <Text style={type.name}>{c.name}</Text>
        </Pressable>
      ))}
      {r.posts.length ? <Text style={styles.section}>Pulses</Text> : null}
      {r.posts.map((p) => (
        <Pressable key={p.id} onPress={() => router.push({ pathname: '/post/[id]', params: { id: p.id } })} style={styles.row}>
          <Icon.Comment size={18} color={color.textSoft} />
          <Text style={[type.body, { flex: 1 }]} numberOfLines={2}>{p.text}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function CreateCommunity({ onDone }: { onDone: (slug: string) => void }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [priv, setPriv] = useState(false);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try {
      onDone(await createCommunity(name, desc, priv, ['#FF7A1A', '#8B5CF6']));
    } catch (e) {
      toast((e as { message?: string }).message ?? 'Création impossible');
    }
    setBusy(false);
  };
  return (
    <Glass strong style={{ padding: 16, gap: 12, marginTop: 12 }}>
      <Field label="Nom de la communauté" value={name} onChangeText={setName} maxLength={40} placeholder="Les pêcheurs de Bretagne" />
      <Field label="Description (facultatif)" value={desc} onChangeText={setDesc} maxLength={300} placeholder="De quoi on parle ici ?" />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <Text style={type.name}>Communauté privée</Text>
          <Text style={type.tiny}>Invisible pour les autres ; on y entre avec un code que tu partages.</Text>
        </View>
        <Switch value={priv} onValueChange={setPriv} trackColor={{ true: color.orange, false: '#3A3650' }} />
      </View>
      <PrimaryButton label="Créer" onPress={go} busy={busy} disabled={name.trim().length < 3} />
    </Glass>
  );
}

function JoinByCode({ onJoined }: { onJoined: (slug: string) => void }) {
  const toast = useToast();
  const [code, setCode] = useState('');
  return (
    <View style={styles.codeRow}>
      <TextInput value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="Code d’une communauté privée" placeholderTextColor={color.textMute} style={styles.codeInput} maxLength={8} autoCapitalize="characters" accessibilityLabel="Code de communauté" />
      <Pressable
        disabled={code.length < 6}
        onPress={async () => {
          try {
            onJoined(await joinWithCode(code));
          } catch (e) {
            toast((e as { message?: string }).message ?? 'Code invalide');
          }
        }}
        style={[styles.smallJoin, code.length < 6 && { opacity: 0.4 }]}>
        <Text style={styles.joinText}>Entrer</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingHorizontal: 16, gap: 14, marginBottom: 14 },
  pad: { paddingHorizontal: 16 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, borderRadius: radius.pill, paddingHorizontal: 16, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  searchInput: { flex: 1, fontFamily: font.body, fontSize: 16, color: color.text, height: 46 },
  section: { fontFamily: font.display, fontSize: 16, color: color.text, marginTop: 20, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  dot: { width: 36, height: 36, borderRadius: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -6, marginTop: 12 },
  cell: { width: '50%', padding: 6 },
  card: { height: 168, borderRadius: radius.md, overflow: 'hidden', padding: 14, justifyContent: 'flex-end', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  private: { position: 'absolute', top: 10, left: 10, fontFamily: font.bodySemi, fontSize: 11, color: '#fff', backgroundColor: 'rgba(7,8,15,0.6)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, overflow: 'hidden' },
  cName: { fontFamily: font.display, fontSize: 17, color: '#fff', letterSpacing: -0.3 },
  cMeta: { fontFamily: font.bodyMedium, fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  join: { marginTop: 10, alignSelf: 'flex-start', height: 32, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: color.orange },
  smallJoin: { height: 34, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: color.orange },
  joined: { backgroundColor: 'rgba(255,255,255,0.18)' },
  joinText: { fontFamily: font.bodySemi, fontSize: 13, color: '#fff' },
  ghost: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  ghostText: { fontFamily: font.bodySemi, fontSize: 14, color: color.text },
  codeRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 12 },
  codeInput: { flex: 1, height: 42, borderRadius: radius.pill, paddingHorizontal: 16, fontFamily: font.body, fontSize: 15, color: color.text, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
});
