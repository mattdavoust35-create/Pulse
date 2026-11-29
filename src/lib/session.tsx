import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { signMedia } from './api';
import { supabase } from './supabase';

export type Profile = {
  id: string;
  handle: string;
  name: string;
  bio: string | null;
  mood: string | null;
  tint: string[];
  avatar_path: string | null;
  voice_bio_path: string | null;
  voice_bio_duration: number | null;
  voice_bio_peaks: number[] | null;
  passions: string[];
  banner_path: string | null;
  theme: string | null;
};

type Ctx = { ready: boolean; session: Session | null; profile: Profile | null; refreshProfile: () => Promise<void>; signOut: () => Promise<void> };
const SessionCtx = createContext<Ctx | null>(null);

/** Who is signed in, and their Pulse profile (null until they finish onboarding). */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null);
      return;
    }
    const { data } = await supabase.from('pulse_profiles').select('*').eq('id', s.user.id).maybeSingle();
    const p = (data as Profile) ?? null;
    if (p) await signMedia([p.avatar_path, p.voice_bio_path, p.banner_path]);
    setProfile(p);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      await loadProfile(data.session);
      if (alive) setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      loadProfile(s);
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const refreshProfile = useCallback(() => loadProfile(session), [loadProfile, session]);
  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, []);

  return <SessionCtx.Provider value={{ ready, session, profile, refreshProfile, signOut }}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('useSession must be used inside SessionProvider');
  return c;
}
