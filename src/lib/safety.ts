import { MEDIA_BUCKET } from './config';
import { supabase } from './supabase';
import type { SheetAction } from '@/components/ui/sheet';

export const REPORT_REASONS = ['Spam ou arnaque', 'Harcèlement ou insultes', 'Contenu choquant ou violent', 'Contenu sexuel', 'Danger pour un mineur', 'Autre'];

export async function report(me: string, target: { postId?: string; commentId?: string; profileId?: string }, reason: string) {
  const { error } = await supabase.from('pulse_reports').insert({
    reporter_id: me,
    post_id: target.postId ?? null,
    comment_id: target.commentId ?? null,
    profile_id: target.profileId ?? null,
    reason,
  });
  if (error) throw error;
}

export async function block(me: string, other: string) {
  const { error } = await supabase.from('pulse_blocks').insert({ blocker_id: me, blocked_id: other });
  if (error && error.code !== '23505') throw error;
}

export async function unblock(me: string, other: string) {
  const { error } = await supabase.from('pulse_blocks').delete().eq('blocker_id', me).eq('blocked_id', other);
  if (error) throw error;
}

export async function listBlocked(me: string) {
  const { data, error } = await supabase
    .from('pulse_blocks')
    .select('blocked:pulse_profiles!pulse_blocks_blocked_id_fkey(id, name, handle)')
    .eq('blocker_id', me);
  if (error) throw error;
  return (data ?? []).map((r) => r.blocked as unknown as { id: string; name: string; handle: string });
}

/** Removes every Pulse file and the Pulse profile; the shared login account stays. */
export async function deleteMyPulseProfile(me: string) {
  const bucket = supabase.storage.from(MEDIA_BUCKET);
  for (;;) {
    const { data } = await bucket.list(me, { limit: 100 });
    const files = (data ?? []).map((f) => `${me}/${f.name}`);
    if (!files.length) break;
    const { error } = await bucket.remove(files);
    if (error) break;
  }
  const { error } = await supabase.rpc('pulse_delete_my_profile');
  if (error) throw error;
}

type Open = (title: string, actions: SheetAction[], subtitle?: string) => void;

/** Standard "report / block" flow for someone else's content. */
export function openSafetySheet(open: Open, toast: (m: string) => void, me: string, who: { id: string; name: string }, target: { postId?: string; commentId?: string; profileId?: string }, after?: () => void) {
  open(`Contenu de ${who.name}`, [
    {
      label: 'Signaler',
      onPress: () =>
        open(
          'Pourquoi signales-tu ?',
          REPORT_REASONS.map((r) => ({
            label: r,
            onPress: async () => {
              try {
                await report(me, target, r);
                toast('Merci, on regarde ça');
              } catch (e) {
                toast((e as { message?: string }).message ?? 'Signalement impossible');
              }
            },
          })),
          'Le signalement est anonyme pour la personne concernée.',
        ),
    },
    {
      label: `Bloquer ${who.name}`,
      danger: true,
      onPress: async () => {
        try {
          await block(me, who.id);
          toast(`${who.name} est bloqué : vous ne vous verrez plus`);
          after?.();
        } catch {
          toast('Blocage impossible');
        }
      },
    },
  ]);
}
