import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field, PrimaryButton } from '@/components/ui/field';
import { Glass } from '@/components/ui/glass';
import { Icon } from '@/components/ui/icons';
import { Backdrop } from '@/components/ui/screen';
import { useToast } from '@/components/ui/toast';
import { deleteMyPulseProfile, listBlocked, unblock } from '@/lib/safety';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { color, font, radius, type } from '@/theme/tokens';

const confirm = (title: string, body: string) =>
  new Promise<boolean>((res) => {
    if (Platform.OS === 'web') res(window.confirm(`${title}\n\n${body}`));
    else Alert.alert(title, body, [{ text: 'Annuler', style: 'cancel', onPress: () => res(false) }, { text: 'Confirmer', style: 'destructive', onPress: () => res(true) }]);
  });

/** Account and privacy: password, blocked people, delete my Pulse profile, sign out. */
export default function Settings() {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, profile, signOut, refreshProfile } = useSession();
  const me = session?.user.id ?? '';
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState<{ id: string; name: string; handle: string }[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (me) listBlocked(me).then(setBlocked).catch(() => {});
    }, [me]),
  );

  const changePw = async () => {
    if (pw.length < 8 || pw !== pw2) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) toast('Changement impossible : ' + error.message);
    else {
      setPw('');
      setPw2('');
      toast('Mot de passe changé');
    }
  };

  const removeProfile = async () => {
    if (!(await confirm('Supprimer mon profil Pulse ?', 'Tes Pulses, commentaires, vocaux, photos et abonnements seront effacés pour de bon. Ton compte de connexion est conservé.'))) return;
    try {
      await deleteMyPulseProfile(me);
      await refreshProfile();
      toast('Ton profil Pulse est supprimé');
    } catch (e) {
      toast('Suppression impossible : ' + ((e as { message?: string }).message ?? ''));
    }
  };

  return (
    <Backdrop>
      <ScrollView contentContainerStyle={[styles.body, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40 }]} keyboardShouldPersistTaps="handled">
        <View style={styles.head}>
          <Pressable accessibilityLabel="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))} style={styles.back}>
            <Icon.Share size={20} />
          </Pressable>
          <Text style={type.h2}>Réglages</Text>
        </View>

        <Glass style={styles.card}>
          <Text style={type.name}>Compte</Text>
          <Text style={type.small}>Connecté avec {session?.user.email}</Text>
          {profile ? <Text style={type.small}>Profil : @{profile.handle}</Text> : null}
        </Glass>

        <Glass style={styles.card}>
          <Text style={type.name}>Changer de mot de passe</Text>
          <Field label="Nouveau mot de passe (8 caractères minimum)" value={pw} onChangeText={setPw} secureTextEntry autoComplete="new-password" />
          <Field label="Le même, une deuxième fois" value={pw2} onChangeText={setPw2} secureTextEntry autoComplete="new-password" />
          {pw2 && pw !== pw2 ? <Text style={styles.err}>Les deux mots de passe sont différents.</Text> : null}
          <PrimaryButton label="Enregistrer le mot de passe" onPress={changePw} busy={busy} disabled={pw.length < 8 || pw !== pw2} />
          <Text style={type.tiny}>Il sert aussi pour tes autres apps qui utilisent ce même compte.</Text>
        </Glass>

        <Glass style={styles.card}>
          <Text style={type.name}>Comptes bloqués</Text>
          {blocked.length ? (
            blocked.map((b) => (
              <View key={b.id} style={styles.row}>
                <Text style={[type.body, { flex: 1 }]}>{b.name} <Text style={type.small}>@{b.handle}</Text></Text>
                <Pressable
                  onPress={async () => {
                    await unblock(me, b.id).catch(() => {});
                    setBlocked((x) => x.filter((y) => y.id !== b.id));
                  }}
                  style={styles.small}>
                  <Text style={styles.smallText}>Débloquer</Text>
                </Pressable>
              </View>
            ))
          ) : (
            <Text style={type.small}>Personne. Tu peux bloquer quelqu’un depuis le menu ··· d’un post ou « Signaler » d’un commentaire.</Text>
          )}
        </Glass>

        <Glass style={styles.card}>
          <Text style={type.name}>Tes données</Text>
          <Text style={type.small}>Tes vocaux, photos et posts ne sont visibles que par les personnes connectées à Pulse (liens privés qui expirent). Pulse est réservé aux 15 ans et plus.</Text>
          <Pressable onPress={removeProfile} style={[styles.small, styles.danger]} accessibilityRole="button">
            <Text style={[styles.smallText, { color: '#FF6B6B' }]}>Supprimer mon profil Pulse</Text>
          </Pressable>
        </Glass>

        <Pressable onPress={signOut} style={styles.out} accessibilityRole="button">
          <Text style={styles.outText}>Se déconnecter</Text>
        </Pressable>
      </ScrollView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: 16, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', transform: [{ scaleX: -1 }] },
  card: { padding: 16, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 4 },
  small: { alignSelf: 'flex-start', height: 38, paddingHorizontal: 14, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  smallText: { fontFamily: font.bodySemi, fontSize: 13, color: color.text },
  danger: { borderColor: 'rgba(255,107,107,0.5)' },
  err: { fontFamily: font.bodyMedium, fontSize: 13, color: '#FF8A7A' },
  out: { alignSelf: 'center', marginTop: 8, height: 44, paddingHorizontal: 20, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  outText: { fontFamily: font.bodySemi, fontSize: 14, color: color.textSoft },
});
