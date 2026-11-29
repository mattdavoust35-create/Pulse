import type { User, Voice } from '@/data/types';
import { mediaUrl, signMedia, toUser, uploadMedia, type NewPost } from './api';
import type { Profile } from './session';
import { supabase } from './supabase';

export type Conversation = { id: string; other: User; otherId: string; otherHandle: string; last?: { text: string; mine: boolean }; lastAt: string; unread: boolean };
export type Message = { id: string; mine: boolean; text?: string; voice?: Voice; createdAt: string };

export async function openConversation(other: string): Promise<string> {
  const { data, error } = await supabase.rpc('pulse_open_conversation', { other });
  if (error) throw error;
  return data as string;
}

export async function listConversations(me: string): Promise<Conversation[]> {
  const { data, error } = await supabase
    .from('pulse_conversations')
    .select('*, a:pulse_profiles!pulse_conversations_user_a_fkey(*), b:pulse_profiles!pulse_conversations_user_b_fkey(*)')
    .order('last_message_at', { ascending: false });
  if (error) throw error;
  const rows = data ?? [];
  const ids = rows.map((r) => r.id as string);
  const last = new Map<string, { text: string; mine: boolean }>();
  if (ids.length) {
    // latest message of each conversation (small lists: one query, grouped here)
    const { data: msgs } = await supabase.from('pulse_messages').select('conversation_id, sender_id, text, voice_duration, created_at').in('conversation_id', ids).order('created_at', { ascending: false }).limit(200);
    for (const m of msgs ?? []) {
      if (last.has(m.conversation_id as string)) continue;
      last.set(m.conversation_id as string, { text: m.text ? (m.text as string) : `Message vocal · ${Math.round((m.voice_duration as number) ?? 0)} s`, mine: m.sender_id === me });
    }
  }
  await signMedia(rows.map((r) => ((r.user_a === me ? r.b : r.a) as unknown as Profile).avatar_path));
  return rows.map((r) => {
    const amA = r.user_a === me;
    const other = (amA ? r.b : r.a) as unknown as Profile;
    const myRead = (amA ? r.last_read_a : r.last_read_b) as string;
    const l = last.get(r.id as string);
    return {
      id: r.id as string,
      other: toUser(other),
      otherId: other.id,
      otherHandle: other.handle,
      last: l,
      lastAt: r.last_message_at as string,
      unread: !!l && !l.mine && new Date(r.last_message_at as string) > new Date(myRead),
    };
  });
}

export async function fetchConversation(id: string, me: string) {
  const { data: c, error } = await supabase
    .from('pulse_conversations')
    .select('*, a:pulse_profiles!pulse_conversations_user_a_fkey(*), b:pulse_profiles!pulse_conversations_user_b_fkey(*)')
    .eq('id', id)
    .maybeSingle();
  if (error || !c) return null;
  const other = (c.user_a === me ? c.b : c.a) as unknown as Profile;
  await signMedia([other.avatar_path]);
  return { other: toUser(other), otherHandle: other.handle };
}

export async function fetchMessages(conv: string, me: string): Promise<Message[]> {
  const { data, error } = await supabase.from('pulse_messages').select('*').eq('conversation_id', conv).order('created_at', { ascending: true }).limit(300);
  if (error) throw error;
  await signMedia((data ?? []).map((m) => m.voice_path as string | null));
  return (data ?? []).map((m) => ({
    id: m.id as string,
    mine: m.sender_id === me,
    text: (m.text as string) ?? undefined,
    voice: m.voice_path ? { src: { uri: mediaUrl(m.voice_path as string) }, duration: (m.voice_duration as number) ?? 0, peaks: (m.voice_peaks as number[]) ?? [], transcript: (m.transcript as string) ?? undefined } : undefined,
    createdAt: m.created_at as string,
  }));
}

export async function sendMessage(me: string, conv: string, m: { text?: string; voice?: NewPost['voice'] }) {
  const voice_path = m.voice ? await uploadMedia(me, m.voice.uri, 'audio', m.voice.type) : null;
  const { error } = await supabase.from('pulse_messages').insert({
    conversation_id: conv,
    sender_id: me,
    text: m.text?.trim() || null,
    voice_path,
    voice_duration: m.voice?.duration ?? null,
    voice_peaks: m.voice?.peaks ?? null,
    transcript: m.voice?.transcript ?? null,
  });
  if (error) throw error;
}

export async function markRead(conv: string) {
  await supabase.rpc('pulse_mark_read', { conv });
}
