import type { Post, User } from '@/data/types';
import { signMedia, toUser } from './api';
import type { Profile } from './session';
import { supabase } from './supabase';

export type Community = { id: string; slug: string; name: string; description: string | null; colors: [string, string]; isPrivate: boolean; members: number; joined: boolean; role: string | null };
export type Challenge = { id: string; title: string; description: string | null; days: number; colors: [string, string]; communityName: string | null; communitySlug: string | null; participants: number; joined: boolean; done: number; doneToday: boolean; faces: User[] };
export type ConstellationNode = { id: string; slug: string; name: string; colors: string[]; members: number; posts7: number; voices7: number; replies7: number; score: number };
export type Constellation = { nodes: ConstellationNode[]; edges: { s: string; t: string; w: number }[] };

const pair = (c: string[] | null): [string, string] => [c?.[0] ?? '#FF7A1A', c?.[1] ?? '#8B5CF6'];

export async function listCommunities(me: string): Promise<Community[]> {
  const [{ data: cs, error }, { data: mems }] = await Promise.all([
    supabase.from('pulse_communities').select('id, slug, name, description, colors, is_private').order('created_at'),
    supabase.from('pulse_community_members').select('community_id, user_id, role'),
  ]);
  if (error) throw error;
  return (cs ?? []).map((c) => {
    const m = (mems ?? []).filter((x) => x.community_id === c.id);
    const mine = m.find((x) => x.user_id === me);
    return { id: c.id, slug: c.slug, name: c.name, description: c.description, colors: pair(c.colors), isPrivate: c.is_private, members: m.length, joined: !!mine, role: mine?.role ?? null };
  });
}

export async function fetchCommunity(slug: string, me: string) {
  const { data: c } = await supabase.from('pulse_communities').select('id, slug, name, description, colors, is_private').eq('slug', slug).maybeSingle();
  if (!c) return null;
  const { data: mems } = await supabase.from('pulse_community_members').select('user_id, role').eq('community_id', c.id);
  const mine = (mems ?? []).find((x) => x.user_id === me);
  let code: string | null = null;
  if (mine) code = ((await supabase.rpc('pulse_community_code', { c: c.id })).data as string) ?? null;
  const community: Community = { id: c.id, slug: c.slug, name: c.name, description: c.description, colors: pair(c.colors), isPrivate: c.is_private, members: (mems ?? []).length, joined: !!mine, role: mine?.role ?? null };
  return { community, code };
}

export async function joinCommunity(me: string, id: string) {
  const { error } = await supabase.from('pulse_community_members').insert({ community_id: id, user_id: me });
  if (error && error.code !== '23505') throw error;
}
export async function leaveCommunity(me: string, id: string) {
  const { error } = await supabase.from('pulse_community_members').delete().eq('community_id', id).eq('user_id', me);
  if (error) throw error;
}
export async function createCommunity(name: string, description: string, isPrivate: boolean, colors: string[]) {
  const { data, error } = await supabase.rpc('pulse_create_community', { p_name: name, p_description: description, p_private: isPrivate, p_colors: colors });
  if (error) throw error;
  return data as string;
}
export async function joinWithCode(code: string) {
  const { data, error } = await supabase.rpc('pulse_join_with_code', { code });
  if (error) throw error;
  return data as string;
}

export async function myCommunities(me: string) {
  const { data } = await supabase.from('pulse_community_members').select('community:pulse_communities(id, slug, name)').eq('user_id', me);
  return (data ?? []).map((r) => r.community as unknown as { id: string; slug: string; name: string }).filter(Boolean);
}

export async function listChallenges(me: string, communityId?: string): Promise<Challenge[]> {
  let q = supabase.from('pulse_challenges').select('id, title, description, days, colors, community:pulse_communities(name, slug)').order('created_at');
  if (communityId) q = q.eq('community_id', communityId);
  const { data: chs, error } = await q;
  if (error) throw error;
  const ids = (chs ?? []).map((c) => c.id);
  if (!ids.length) return [];
  const [{ data: mems }, { data: checks }] = await Promise.all([
    supabase.from('pulse_challenge_members').select('challenge_id, user_id, member:pulse_profiles(*)').in('challenge_id', ids),
    supabase.from('pulse_challenge_checkins').select('challenge_id, user_id, day').eq('user_id', me).in('challenge_id', ids),
  ]);
  await signMedia((mems ?? []).map((m) => (m.member as unknown as Profile)?.avatar_path));
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  return (chs ?? []).map((c) => {
    const m = (mems ?? []).filter((x) => x.challenge_id === c.id);
    const mine = (checks ?? []).filter((x) => x.challenge_id === c.id);
    const comm = c.community as unknown as { name: string; slug: string } | null;
    return {
      id: c.id,
      title: c.title,
      description: c.description,
      days: c.days,
      colors: pair(c.colors),
      communityName: comm?.name ?? null,
      communitySlug: comm?.slug ?? null,
      participants: m.length,
      joined: m.some((x) => x.user_id === me),
      done: mine.length,
      doneToday: mine.some((x) => x.day === today),
      faces: m.slice(0, 3).map((x) => toUser(x.member as unknown as Profile)).filter(Boolean),
    };
  });
}

export async function setChallenge(me: string, id: string, on: boolean) {
  const t = supabase.from('pulse_challenge_members');
  const { error } = on ? await t.insert({ challenge_id: id, user_id: me }) : await t.delete().eq('challenge_id', id).eq('user_id', me);
  if (error && error.code !== '23505') throw error;
}
export async function checkIn(me: string, id: string, on: boolean) {
  const t = supabase.from('pulse_challenge_checkins');
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });
  const { error } = on ? await t.insert({ challenge_id: id, user_id: me }) : await t.delete().eq('challenge_id', id).eq('user_id', me).eq('day', today);
  if (error && error.code !== '23505') throw error;
}

export async function fetchConstellation(): Promise<Constellation> {
  const { data, error } = await supabase.rpc('pulse_constellation');
  if (error) throw error;
  return data as Constellation;
}

export type SearchResults = { people: (User & { handle: string })[]; communities: Community[]; posts: Pick<Post, 'id' | 'text'>[] };

export async function search(q: string, me: string): Promise<SearchResults> {
  const term = q.trim().replace(/[%_,()]/g, ' ');
  if (term.length < 2) return { people: [], communities: [], posts: [] };
  const like = `%${term}%`;
  const [ppl, comms, posts] = await Promise.all([
    supabase.from('pulse_profiles').select('*').or(`name.ilike.${like},handle.ilike.${like}`).limit(10),
    listCommunities(me),
    supabase.from('pulse_posts').select('id, text').ilike('text', like).order('created_at', { ascending: false }).limit(10),
  ]);
  await signMedia((ppl.data ?? []).map((p) => (p as Profile).avatar_path));
  return {
    people: (ppl.data ?? []).filter((p) => p.id !== me).map((p) => ({ ...toUser(p as Profile), handle: (p as Profile).handle })),
    communities: comms.filter((c) => c.name.toLowerCase().includes(term.toLowerCase()) || (c.description ?? '').toLowerCase().includes(term.toLowerCase())),
    posts: (posts.data ?? []).map((p) => ({ id: p.id as string, text: (p.text as string) ?? '' })),
  };
}
