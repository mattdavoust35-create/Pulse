import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Field, PrimaryButton } from '@/components/ui/field';
import { Glass } from '@/components/ui/glass';
import { LogoMark } from '@/components/ui/logo';
import { Backdrop } from '@/components/ui/screen';
import { supabase } from '@/lib/supabase';
import { APP_NAME, color, font, type } from '@/theme/tokens';

type Mode = 'signin' | 'signup' | 'verify';

/** Sign in or create an account (e-mail + password, with the e-mail code when confirmation is required). */
export default function Auth() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);

  const go = async () => {
    setBusy(true);
    setMsg(null);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
        if (error) throw error;
        // Supabase answers "ok" without sending anything when the e-mail already has an account
        if (data.user && (data.user.identities ?? []).length === 0) {
          setMode('signin');
          setMsg({ text: 'Tu as déjà un compte avec cet e-mail (le même que pour tes autres apps) : connecte-toi avec ton mot de passe habituel.' });
          return;
        }
        if (!data.session) {
          setMode('verify');
          setMsg({ text: 'On t’a envoyé un e-mail. Entre le code reçu, ou clique sur le lien puis reviens te connecter.' });
        }
      } else if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'signup' });
        if (error) throw error;
      }
    } catch (e) {
      setMsg({ text: frenchError(e), bad: true });
    } finally {
      setBusy(false);
    }
  };

  const valid = mode === 'verify' ? code.trim().length >= 6 : /.+@.+\..+/.test(email.trim()) && password.length >= 8;

  return (
    <Backdrop>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 30 }]} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <LogoMark size={64} />
            <Text style={styles.name}>{APP_NAME}</Text>
            <Text style={[type.small, { textAlign: 'center' }]}>Le réseau social qui te rapproche vraiment. Ici, on se parle.</Text>
          </View>
          <Glass strong style={styles.card}>
            <View style={{ gap: 14 }}>
              <Text style={type.h2}>{mode === 'signup' ? 'Créer ton compte' : mode === 'signin' ? 'Te connecter' : 'Confirmer ton e-mail'}</Text>
              {mode !== 'verify' ? (
                <>
                  <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="toi@exemple.fr" />
                  <Field label="Mot de passe (8 caractères minimum)" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="••••••••" />
                </>
              ) : (
                <Field label="Code reçu par e-mail" value={code} onChangeText={setCode} keyboardType="number-pad" autoComplete="one-time-code" placeholder="123456" maxLength={10} />
              )}
              {msg ? <Text style={[styles.msg, msg.bad && { color: '#FF8A7A' }]}>{msg.text}</Text> : null}
              <PrimaryButton label={mode === 'signup' ? 'Créer mon compte' : mode === 'signin' ? 'Me connecter' : 'Valider le code'} onPress={go} busy={busy} disabled={!valid} />
              <Pressable onPress={() => { setMode(mode === 'signup' ? 'signin' : 'signup'); setMsg(null); }} style={styles.switch}>
                <Text style={styles.switchText}>{mode === 'signup' ? 'Déjà un compte ? Se connecter' : 'Pas encore de compte ? En créer un'}</Text>
              </Pressable>
            </View>
          </Glass>
          <Text style={styles.legal}>Version de test. En créant un compte, tu acceptes que tes publications soient visibles par les autres testeurs.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Backdrop>
  );
}

function frenchError(e: unknown) {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou mot de passe incorrect.';
  if (/already registered|already exists/i.test(m)) return 'Ce compte existe déjà : connecte-toi.';
  if (/Email not confirmed/i.test(m)) return 'Confirme d’abord ton e-mail (regarde tes mails, et les spams).';
  if (/rate limit|too many/i.test(m)) return 'Trop d’essais d’un coup. Réessaie dans quelques minutes.';
  if (/expired|invalid.*token|otp/i.test(m)) return 'Code invalide ou expiré.';
  if (/password/i.test(m)) return 'Mot de passe trop faible : 8 caractères minimum.';
  return 'Ça n’a pas marché : ' + m;
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 20, gap: 24, maxWidth: 480, width: '100%', alignSelf: 'center' },
  brand: { alignItems: 'center', gap: 8 },
  name: { fontFamily: font.display, fontSize: 40, color: color.text, letterSpacing: -1.2 },
  card: { padding: 20 },
  msg: { fontFamily: font.bodyMedium, fontSize: 14, color: color.textSoft, lineHeight: 20 },
  switch: { alignSelf: 'center', padding: 8 },
  switchText: { fontFamily: font.bodySemi, fontSize: 14, color: color.amber },
  legal: { fontFamily: font.body, fontSize: 12, color: color.textMute, textAlign: 'center' },
});
