import type { User, Voice } from '@/data/types';
import { mediaUrl, signMedia, toUser, uploadMedia, type NewPost } from './api';
import type { Profile } from './session';
import { supabase } from './supabase';

export type Story = { id: string; kind: 'photo' | 'voice' | 'text'; image?: string; voice?: Voice; text?: string; colors: [string, string]; createdAt: string; age: string; seen: boolean };
export type StoryGroup = { user: User; userId: string; handle: string; stories: Story[]; allSeen: boolean; mine: boolean };

const ageLabel = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 1 ? 'à l’instant' : m < 60 ? `${m} min` : `${Math.round(m / 60)} h`;
};

/** Stories of the last 24 h from me and the people I follow, grouped by person (unseen first). */
export async function fetchStoryGroups(me: string): Promise<StoryGroup[]> {
  const { data, error } = await supabase
    .from('pulse_stories')
    .select('*, author:pulse_profiles!pulse_stories_author_id_fkey(*)')
    .order('created_at', { ascending: true });
  if (error) throw error;
  const rows = data ?? [];
  if (!rows.length) return [];
  const { data: views } = await supabase.from('pulse_story_views').select('story_id').eq('viewer_id', me).in('story_id', rows.map((r) => r.id));
  const seen = new Set((views ?? []).map((v) => v.story_id as string));
  await signMedia(rows.flatMap((r) => [r.media_path as string | null, r.voice_path as string | null, (r.author as Profile).avatar_path]));
  const groups = new Map<string, StoryGroup>();
  for (const r of rows) {
    const a = r.author as Profile;
    const g = groups.get(a.id) ?? { user: toUser(a), userId: a.id, handle: a.handle, stories: [], allSeen: true, mine: a.id === me };
    const s: Story = {
      id: r.id as string,
      kind: r.kind as Story['kind'],
      image: r.media_path ? mediaUrl(r.media_path as string) : undefined,
      voice: r.voice_path ? { src: { uri: mediaUrl(r.voice_path as string) }, duration: (r.voice_duration as number) ?? 0, peaks: (r.voice_peaks as number[]) ?? [], transcript: (r.transcript as string) ?? undefined } : undefined,
      text: (r.text as string) ?? undefined,
      colors: [((r.colors as string[]) ?? [])[0] ?? '#FF7A1A', ((r.colors as string[]) ?? [])[1] ?? '#8B5CF6'],
      createdAt: r.created_at as string,
      age: ageLabel(r.created_at as string),
      seen: a.id === me || seen.has(r.id as string),
    };
    g.stories.push(s);
    if (!s.seen) g.allSeen = false;
    groups.set(a.id, g);
  }
  return [...groups.values()].sort((x, y) => Number(y.mine) - Number(x.mine) || Number(x.allSeen) - Number(y.allSeen));
}

export async function markStorySeen(me: string, storyId: string) {
  await supabase.from('pulse_story_views').upsert({ story_id: storyId, viewer_id: me }, { onConflict: 'story_id,viewer_id', ignoreDuplicates: true });
}

export async function storyViewers(storyId: string) {
  const { data } = await supabase.from('pulse_story_views').select('viewer:pulse_profiles!pulse_story_views_viewer_id_fkey(name)').eq('story_id', storyId);
  return (data ?? []).map((r) => (r.viewer as unknown as { name: string })?.name).filter(Boolean);
}

export async function createStory(me: string, s: { image?: { uri: string; type: string }; voice?: NewPost['voice']; text?: string; colors: string[] }) {
  const media_path = s.image ? await uploadMedia(me, s.image.uri, 'image', s.image.type) : null;
  const voice_path = s.voice ? await uploadMedia(me, s.voice.uri, 'audio', s.voice.type) : null;
  const { error } = await supabase.from('pulse_stories').insert({
    author_id: me,
    kind: media_path ? 'photo' : voice_path ? 'voice' : 'text',
    media_path,
    voice_path,
    voice_duration: s.voice?.duration ?? null,
    voice_peaks: s.voice?.peaks ?? null,
    transcript: s.voice?.transcript ?? null,
    text: s.text?.trim() || null,
    colors: s.colors,
  });
  if (error) throw error;
}

export async function deleteStory(id: string) {
  const { error } = await supabase.from('pulse_stories').delete().eq('id', id);
  if (error) throw error;
}
