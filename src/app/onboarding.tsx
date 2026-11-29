import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Field, PrimaryButton } from '@/components/ui/field';
import { Backdrop } from '@/components/ui/screen';
import { createProfile } from '@/lib/api';
import { acceptPendingInvite } from '@/lib/invite';
import { useSession } from '@/lib/session';
import { color, font, type } from '@/theme/tokens';

const TINTS: [string, string][] = [['#FF7A1A', '#8B5CF6'], ['#FF3D8B', '#FFB23F'], ['#5B8CFF', '#8B5CF6'], ['#3DDC97', '#5B8CFF'], ['#FFB23F', '#3DDC97'], ['#C04CFD', '#FF3D8B']];
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9._]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 24);

/** First launch after sign-up: pick a name, a @handle and your colours. */
export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { session, refreshProfile, signOut } = useSession();
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [touched, setTouched] = useState(false);
  const [tint, setTint] = useState(TINTS[0]);
  const [birth, setBirth] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const h = touched ? handle : slug(name);
  const bd = parseBirth(birth);
  const tooYoung = !!bd && bd > new Date(new Date().getFullYear() - 15, new Date().getMonth(), new Date().getDate());
  const ok = name.trim().length >= 1 && /^[a-z0-9._]{3,24}$/.test(h) && !!bd && !tooYoung;

  const save = async () => {
    if (!session) return;
    setBusy(true);
    setErr(null);
    try {
      await createProfile(session.user.id, name, h, tint, bd!.toISOString().slice(0, 10));
      await acceptPendingInvite().catch(() => {});
      await refreshProfile();
    } catch (e) {
      const m = (e as { code?: string; message?: string }) ?? {};
      setErr(m.code === '23505' ? 'Ce @pseudo est déjà pris, choisis-en un autre.' : 'Impossible d’enregistrer : ' + (m.message ?? ''));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Backdrop>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 30, paddingBottom: insets.bottom + 30 }]} keyboardShouldPersistTaps="handled">
          <Text style={type.title}>Bienvenue sur Pulse</Text>
          <Text style={type.small}>Comment tes amis vont te reconnaître ?</Text>
          <View style={{ alignItems: 'center', marginVertical: 8 }}>
            <Avatar user={{ id: 'me', name: name || '?', handle: h, tint }} size={96} ring="story" />
          </View>
          <Field label="Ton prénom ou ton nom" value={name} onChangeText={setName} maxLength={40} placeholder="Matthis" />
          <Field label="Ton @pseudo (lettres, chiffres, . et _)" value={h} onChangeText={(t) => { setTouched(true); setHandle(t.toLowerCase().replace(/[^a-z0-9._]/g, '')); }} autoCapitalize="none" maxLength={24} placeholder="matthis.d" />
          <Field label="Ta date de naissance (JJ/MM/AAAA)" value={birth} onChangeText={(t) => setBirth(maskDate(t))} keyboardType="number-pad" maxLength={10} placeholder="14/03/2004" />
          {tooYoung ? <Text style={styles.err}>Pulse est réservé aux 15 ans et plus.</Text> : <Text style={styles.small}>Elle n’est jamais affichée. Pulse est réservé aux 15 ans et plus.</Text>}
          <Text style={styles.label}>Tes couleurs</Text>
          <View style={styles.tints}>
            {TINTS.map((t) => (
              <Pressable key={t.join()} onPress={() => setTint(t)} accessibilityLabel={`Couleurs ${t.join(' et ')}`} style={[styles.tint, tint === t && styles.tintOn]}>
                <LinearGradient colors={t} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
              </Pressable>
            ))}
          </View>
          {err ? <Text style={styles.err}>{err}</Text> : null}
          <PrimaryButton label="C’est parti" onPress={save} busy={busy} disabled={!ok} />
          <Pressable onPress={signOut} style={{ alignSelf: 'center', padding: 8 }}>
            <Text style={styles.out}>Se déconnecter</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Backdrop>
  );
}

function maskDate(t: string) {
  const d = t.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean).join('/');
}

function parseBirth(s: string): Date | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCDate() !== d || date.getUTCMonth() !== mo - 1 || y < 1900 || date > new Date()) return null;
  return date;
}

const styles = StyleSheet.create({
  small: { fontFamily: font.body, fontSize: 12, color: color.textMute, marginTop: -8 },
  wrap: { paddingHorizontal: 20, gap: 16, maxWidth: 480, width: '100%', alignSelf: 'center' },
  label: { fontFamily: font.bodySemi, fontSize: 13, color: color.textSoft },
  tints: { flexDirection: 'row', gap: 12, flexWrap: 'wrap' },
  tint: { width: 44, height: 44, borderRadius: 22, overflow: 'hidden', borderWidth: 2, borderColor: 'transparent' },
  tintOn: { borderColor: '#fff' },
  err: { fontFamily: font.bodyMedium, fontSize: 14, color: '#FF8A7A' },
  out: { fontFamily: font.bodySemi, fontSize: 14, color: color.textMute },
});
