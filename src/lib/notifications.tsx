import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import type { User } from '@/data/types';
import { signMedia, toUser } from './api';
import type { Profile } from './session';
import { useSession } from './session';
import { supabase } from './supabase';

export type Notif = {
  id: string;
  kind: 'flame' | 'comment' | 'reply' | 'echo' | 'follow' | 'vote' | 'mirror';
  actor: User;
  actorHandle: string;
  postId: string | null;
  postText: string | null;
  createdAt: string;
  read: boolean;
};

type Ctx = { items: Notif[]; unread: number; refresh: () => Promise<void>; markAllRead: () => Promise<void> };
const NotifCtx = createContext<Ctx>({ items: [], unread: 0, refresh: async () => {}, markAllRead: async () => {} });

/** The bell: notifications written by database triggers, kept live with Realtime. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { session, profile } = useSession();
  const me = profile ? session?.user.id : undefined;
  const [items, setItems] = useState<Notif[]>([]);

  const refresh = useCallback(async () => {
    if (!me) {
      setItems([]);
      return;
    }
    const { data } = await supabase
      .from('pulse_notifications')
      .select('id, kind, post_id, created_at, read_at, actor:pulse_profiles!pulse_notifications_actor_id_fkey(*), post:pulse_posts(text, question)')
      .eq('user_id', me)
      .order('created_at', { ascending: false })
      .limit(60);
    const rows = data ?? [];
    await signMedia(rows.map((r) => (r.actor as unknown as Profile)?.avatar_path));
    setItems(
      rows
        .filter((r) => r.actor)
        .map((r) => {
          const a = r.actor as unknown as Profile;
          const p = r.post as unknown as { text: string | null; question: string | null } | null;
          return {
            id: r.id as string,
            kind: r.kind as Notif['kind'],
            actor: toUser(a),
            actorHandle: a.handle,
            postId: (r.post_id as string) ?? null,
            postText: p?.text ?? p?.question ?? null,
            createdAt: r.created_at as string,
            read: !!r.read_at,
          };
        }),
    );
  }, [me]);

  useEffect(() => {
    if (!me) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch, state is set after the network answers
    refresh();
    const ch = supabase
      .channel('pulse-notifs-' + me)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pulse_notifications', filter: `user_id=eq.${me}` }, () => refresh())
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [me, refresh]);

  const markAllRead = useCallback(async () => {
    if (!me || !items.some((n) => !n.read)) return;
    setItems((x) => x.map((n) => ({ ...n, read: true })));
    await supabase.from('pulse_notifications').update({ read_at: new Date().toISOString() }).eq('user_id', me).is('read_at', null);
  }, [me, items]);

  return <NotifCtx.Provider value={{ items, unread: items.filter((n) => !n.read).length, refresh, markAllRead }}>{children}</NotifCtx.Provider>;
}

export const useNotifications = () => useContext(NotifCtx);
