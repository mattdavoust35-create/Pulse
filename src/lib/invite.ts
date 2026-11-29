import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Share } from 'react-native';

import { supabase } from './supabase';

export const WEB_URL = 'https://pulse-mu-lemon.vercel.app';
const KEY = 'pulse-invite';

// Read "?invite=handle" as soon as the web app loads, before the router rewrites the address.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  const h = new URLSearchParams(window.location.search).get('invite');
  if (h && /^[a-z0-9._]{3,24}$/i.test(h)) {
    try {
      window.localStorage.setItem(KEY, h.toLowerCase());
    } catch {}
  }
}

export async function getInvite(): Promise<string | null> {
  try {
    return Platform.OS === 'web' ? window.localStorage.getItem(KEY) : await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

async function clearInvite() {
  try {
    if (Platform.OS === 'web') window.localStorage.removeItem(KEY);
    else await AsyncStorage.removeItem(KEY);
  } catch {}
}

/** After the new member's profile exists: follow each other with whoever invited them. */
export async function acceptPendingInvite() {
  const h = await getInvite();
  if (!h) return;
  await supabase.rpc('pulse_accept_invite', { inviter_handle: h });
  await clearInvite();
}

export const inviteLink = (handle: string) => `${WEB_URL}/?invite=${encodeURIComponent(handle)}`;

/** Open the phone's share sheet (WhatsApp, SMS, Snap…); on a computer, copy the link instead. */
export async function shareInvite(handle: string, name: string): Promise<'shared' | 'copied' | 'failed'> {
  const url = inviteLink(handle);
  const message = `${name} t'invite sur Pulse, le réseau social où on se parle en vocal 🎙️ ${url}`;
  try {
    if (Platform.OS === 'web') {
      if (navigator.share) {
        await navigator.share({ title: 'Pulse', text: message, url });
        return 'shared';
      }
      await navigator.clipboard.writeText(message);
      return 'copied';
    }
    await Share.share({ message });
    return 'shared';
  } catch (e) {
    if ((e as { name?: string })?.name === 'AbortError') return 'shared';
    return 'failed';
  }
}
