import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Svg, { Path } from 'react-native-svg';

import { Field, PrimaryButton } from '@/components/ui/field';
import { Glass } from '@/components/ui/glass';
import { LogoMark } from '@/components/ui/logo';
import { Backdrop } from '@/components/ui/screen';
import { getInvite } from '@/lib/invite';
import { supabase } from '@/lib/supabase';
import { APP_NAME, color, font, type } from '@/theme/tokens';

type Mode = 'signin' | 'signup' | 'verify' | 'code';

/** Sign in or create an account (e-mail + password, with the e-mail code when confirmation is required). */
export default function Auth() {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const [inviter, setInviter] = useState<string | null>(null);
  useEffect(() => {
    getInvite().then(setInviter);
  }, []);

  const apple = async () => {
    setMsg(null);
    if (Platform.OS !== 'web') {
      setMsg({ text: 'La connexion Apple arrive avec l’app iPhone. En attendant, utilise un code par e-mail.', bad: true });
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'apple', options: { redirectTo: window.location.origin } });
    if (error) setMsg({ text: frenchError(error), bad: true });
  };

  const sendCode = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true, emailRedirectTo: Platform.OS === 'web' ? window.location.origin : undefined },
      });
      if (error) throw error;
      setMode('code');
      setMsg({ text: 'C’est envoyé. Dans le mail, touche « Se connecter ». Si ça ne t’ouvre pas Pulse connecté : appuie longtemps sur « Se connecter », copie le lien et colle-le ici.' });
    } catch (e) {
      setMsg({ text: frenchError(e), bad: true });
    } finally {
      setBusy(false);
    }
  };

  const go = async () => {
    setBusy(true);
    setMsg(null);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: Platform.OS === 'web' ? window.location.origin : undefined },
        });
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
        const c = code.trim();
        // the e-mail may hold a link instead of a code: pasting it here opens it in this same app
        if (/^https?:\/\//.test(c) && Platform.OS === 'web') {
          window.location.href = c;
          return;
        }
        const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: c, type: mode === 'code' ? 'email' : 'signup' });
        if (error) throw error;
      }
    } catch (e) {
      setMsg({ text: frenchError(e), bad: true });
    } finally {
      setBusy(false);
    }
  };

  const emailOk = /.+@.+\..+/.test(email.trim());
  const valid = mode === 'verify' || mode === 'code' ? code.trim().length >= 6 : /.+@.+\..+/.test(email.trim()) && password.length >= 8;

  return (
    <Backdrop>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 30 }]} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <LogoMark size={64} />
            <Text style={styles.name}>{APP_NAME}</Text>
            <Text style={[type.small, { textAlign: 'center' }]}>Le réseau social qui te rapproche vraiment. Ici, on se parle.</Text>
            {inviter ? (
              <View style={styles.invited}>
                <Text style={styles.invitedText}>@{inviter} t’invite sur Pulse 🎉</Text>
              </View>
            ) : null}
          </View>
          <Glass strong style={styles.card}>
            <View style={{ gap: 14 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Continuer avec Apple" onPress={apple} style={({ pressed }) => [styles.apple, pressed && { opacity: 0.85 }]}>
                <AppleLogo />
                <Text style={styles.appleText}>Continuer avec Apple</Text>
              </Pressable>
              <View style={styles.or}>
                <View style={styles.line} />
                <Text style={styles.orText}>ou avec ton e-mail</Text>
                <View style={styles.line} />
              </View>
              <Text style={type.h2}>{mode === 'signup' ? 'Créer ton compte' : mode === 'signin' ? 'Te connecter' : mode === 'code' ? 'Code de connexion' : 'Confirmer ton e-mail'}</Text>
              {mode !== 'verify' && mode !== 'code' ? (
                <>
                  <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="toi@exemple.fr" />
                  <Field label="Mot de passe (facultatif)" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="••••••••" />
                </>
              ) : (
                <Field label="Code reçu, ou lien « Se connecter » copié depuis le mail" value={code} onChangeText={setCode} autoCapitalize="none" autoComplete="one-time-code" placeholder="123456 ou https://…" maxLength={2000} />
              )}
              {msg ? <Text style={[styles.msg, msg.bad && { color: '#FF8A7A' }]}>{msg.text}</Text> : null}
              {(mode === 'signin' || mode === 'signup') && password.length === 0 ? (
                // no password typed: the main button sends a one-time code instead
                <PrimaryButton label="Recevoir un code par e-mail" onPress={sendCode} busy={busy} disabled={!emailOk} />
              ) : (
                <PrimaryButton label={mode === 'signup' ? 'Créer mon compte' : mode === 'signin' ? 'Me connecter' : 'Valider le code'} onPress={go} busy={busy} disabled={!valid} />
              )}
              {(mode === 'signin' || mode === 'signup') && password.length === 0 ? (
                <Text style={styles.hint}>Pas de mot de passe (compte Apple) ? Laisse le champ vide : on t’envoie un code.</Text>
              ) : null}
              {mode === 'code' || mode === 'verify' ? (
                <Pressable onPress={() => { setMode('signin'); setCode(''); setMsg(null); }} style={styles.switch}>
                  <Text style={[styles.switchText, { color: color.textSoft }]}>Changer d’e-mail</Text>
                </Pressable>
              ) : null}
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

function AppleLogo() {
  return (
    <Svg width={18} height={22} viewBox="0 0 17 21">
      <Path fill="#000" d="M14.1 11.2c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9C3.6 5.3 1.9 6.3 1 8c-1.9 3.2-.5 8 1.3 10.6.9 1.3 1.9 2.7 3.3 2.6 1.3-.1 1.8-.8 3.4-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.2-2.6 1-1.5 1.4-2.9 1.4-3-.1 0-2.9-1.1-2.9-4.4zM11.5 3.5c.7-.9 1.2-2.1 1.1-3.3-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.2 1.1.1 2.3-.6 3-1.5z" />
    </Svg>
  );
}

function frenchError(e: unknown) {
  const m = (e as { message?: string })?.message ?? String(e);
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou mot de passe incorrect.';
  if (/already registered|already exists/i.test(m)) return 'Ce compte existe déjà : connecte-toi.';
  if (/Email not confirmed/i.test(m)) return 'Confirme d’abord ton e-mail (regarde tes mails, et les spams).';
  if (/rate limit|too many/i.test(m)) return 'Trop d’essais d’un coup. Réessaie dans quelques minutes.';
  if (/expired|invalid.*token|otp/i.test(m)) return 'Code invalide ou expiré.';
  if (/provider is not enabled|Unsupported provider|validation_failed/i.test(m)) return 'La connexion Apple n’est pas encore activée pour la version web (réglage Supabase à faire).';
  if (/Signups not allowed|not authorized/i.test(m)) return 'Envoi d’e-mail refusé par le serveur (limite d’envoi atteinte ou adresse non autorisée).';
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
  apple: { height: 54, borderRadius: 27, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  appleText: { fontFamily: font.bodySemi, fontSize: 16, color: '#000' },
  or: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.12)' },
  orText: { fontFamily: font.bodyMedium, fontSize: 12, color: color.textMute },
  invited: { marginTop: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: 'rgba(255,178,63,0.14)', borderWidth: 1, borderColor: 'rgba(255,178,63,0.4)' },
  invitedText: { fontFamily: font.bodySemi, fontSize: 14, color: color.amber },
  hint: { fontFamily: font.body, fontSize: 13, color: color.textMute, textAlign: 'center' },
  legal: { fontFamily: font.body, fontSize: 12, color: color.textMute, textAlign: 'center' },
});
