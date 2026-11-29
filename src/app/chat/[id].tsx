import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Recording } from '@/audio/recorder';
import { VoicePlayer } from '@/components/feed/voice-player';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { Backdrop } from '@/components/ui/screen';
import { useToast } from '@/components/ui/toast';
import { VoiceCapture } from '@/components/ui/voice-capture';
import type { User } from '@/data/types';
import { toUser } from '@/lib/api';
import { fetchConversation, fetchMessages, markRead, sendMessage, type Message } from '@/lib/messages';
import { useSession } from '@/lib/session';
import { supabase } from '@/lib/supabase';
import { color, font } from '@/theme/tokens';

/** One private conversation: text and voice messages, live. */
export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session, profile } = useSession();
  const me = session?.user.id ?? '';
  const [other, setOther] = useState<{ user: User; handle: string } | null>(null);
  const [msgs, setMsgs] = useState<Message[] | null>(null);
  const [text, setText] = useState('');
  const [voice, setVoice] = useState<Recording | null>(null);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);

  const load = useCallback(async () => {
    const m = await fetchMessages(id, me).catch(() => []);
    setMsgs(m);
    markRead(id).catch(() => {});
  }, [id, me]);

  useEffect(() => {
    fetchConversation(id, me).then((c) => c && setOther({ user: c.other, handle: c.otherHandle }));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch, state is set after the network answers
    load();
    const ch = supabase
      .channel('pulse-chat-' + id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pulse_messages', filter: `conversation_id=eq.${id}` }, () => load())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id, me, load]);

  const send = async () => {
    if (!text.trim() && !voice) return;
    setSending(true);
    try {
      await sendMessage(me, id, { text, voice: voice ?? undefined });
      setText('');
      setVoice(null);
      await load();
    } catch (e) {
      toast('Envoi impossible : ' + ((e as { message?: string }).message ?? ''));
    } finally {
      setSending(false);
    }
  };

  if (!profile) return null;
  const meUser = toUser(profile);

  return (
    <Backdrop>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={[styles.head, { paddingTop: insets.top + 6 }]}>
          <Pressable accessibilityLabel="Retour" onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))} style={styles.back}>
            <Icon.Share size={20} />
          </Pressable>
          {other ? (
            <Pressable onPress={() => router.push({ pathname: '/u/[handle]', params: { handle: other.handle } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <Avatar user={other.user} size={38} />
              <Text style={styles.name}>{other.user.name}</Text>
            </Pressable>
          ) : null}
        </View>
        {msgs === null ? (
          <ActivityIndicator color={color.orange} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            ref={listRef}
            data={msgs}
            keyExtractor={(m) => m.id}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={styles.empty}>Envoie le premier message, à l’écrit ou en vocal.</Text>}
            renderItem={({ item: m }) => (
              <View style={[styles.bubbleRow, m.mine && { justifyContent: 'flex-end' }]}>
                <View style={[styles.bubble, m.mine ? styles.mine : styles.theirs, m.voice && { width: '78%' }]}>
                  {m.voice ? <VoicePlayer track={{ id: 'm-' + m.id, voice: m.voice, author: m.mine ? meUser : (other?.user ?? meUser), title: 'Message vocal' }} compact /> : null}
                  {m.text ? <Text style={styles.text}>{m.text}</Text> : null}
                  <Text style={styles.time}>{new Date(m.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</Text>
                </View>
              </View>
            )}
          />
        )}
        <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
          {voice ? <VoiceCapture me={meUser} value={voice} onChange={setVoice} size="compact" /> : null}
          <View style={styles.bar}>
            {!voice ? <VoiceCapture me={meUser} value={null} onChange={setVoice} size="compact" /> : null}
            <TextInput value={text} onChangeText={setText} placeholder="Message…" placeholderTextColor={color.textMute} style={styles.input} multiline maxLength={2000} accessibilityLabel="Message" />
            <Pressable onPress={send} disabled={sending || (!text.trim() && !voice)} accessibilityLabel="Envoyer" style={[styles.send, (sending || (!text.trim() && !voice)) && { opacity: 0.4 }]}>
              {sending ? <ActivityIndicator color="#fff" size="small" /> : <Icon.Share size={20} />}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Backdrop>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)', transform: [{ scaleX: -1 }] },
  name: { fontFamily: font.bodySemi, fontSize: 16, color: color.text },
  list: { padding: 16, gap: 8, maxWidth: 640, width: '100%', alignSelf: 'center', flexGrow: 1, justifyContent: 'flex-end' },
  empty: { color: color.textMute, fontFamily: font.body, fontSize: 14, textAlign: 'center' },
  bubbleRow: { flexDirection: 'row' },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  mine: { backgroundColor: 'rgba(255,106,43,0.28)', borderBottomRightRadius: 6 },
  theirs: { backgroundColor: 'rgba(255,255,255,0.08)', borderBottomLeftRadius: 6 },
  text: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.text },
  time: { fontFamily: font.bodyMedium, fontSize: 10.5, color: color.textMute, alignSelf: 'flex-end' },
  composer: { paddingHorizontal: 12, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(7,8,15,0.92)' },
  bar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, maxWidth: 640, width: '100%', alignSelf: 'center' },
  input: { flex: 1, minHeight: 52, maxHeight: 120, borderRadius: 26, paddingHorizontal: 18, paddingTop: 15, paddingBottom: 12, fontFamily: font.body, fontSize: 16, color: color.text, backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  send: { width: 52, height: 52, borderRadius: 26, backgroundColor: color.orange, alignItems: 'center', justifyContent: 'center' },
});
