import { MEDIA_BUCKET, SUPABASE_URL } from './config';
import type { Profile } from './session';
import { supabase } from './supabase';
import type { FeedKey, Post, User, Voice } from '@/data/types';

// Media are private: every file is read through a signed URL valid for a few hours.
const SIGN_SECONDS = 6 * 3600;
const signed = new Map<string, { url: string; at: number }>();

/** Signs every path not already signed recently, in one request. Call before mediaUrl(). */
export async function signMedia(paths: (string | null | undefined)[]) {
  const now = Date.now();
  const todo = [...new Set(paths.filter((p): p is string => !!p))].filter((p) => {
    const s = signed.get(p);
    return !s || now - s.at > (SIGN_SECONDS - 3600) * 1000;
  });
  if (!todo.length) return;
  const { data } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(todo, SIGN_SECONDS);
  (data ?? []).forEach((d) => {
    if (d.signedUrl && d.path) signed.set(d.path, { url: d.signedUrl, at: now });
  });
}

/** Signed URL of a media path (empty until signMedia has run for it). */
export const mediaUrl = (path: string) => signed.get(path)?.url ?? '';
void SUPABASE_URL;

export const toUser = (p: Pick<Profile, 'id' | 'name' | 'handle' | 'tint'> & { avatar_path?: string | null }): User => ({
  id: p.id,
  name: p.name,
  handle: p.handle,
  tint: [p.tint?.[0] ?? '#FF7A1A', p.tint?.[1] ?? '#8B5CF6'] as const,
  photo: p.avatar_path ? { uri: mediaUrl(p.avatar_path) } : undefined,
});

const voiceOf = (path: string | null, duration: number | null, peaks: number[] | null, transcript?: string | null): Voice | undefined =>
  path ? { src: { uri: mediaUrl(path) }, duration: duration ?? 0, peaks: peaks ?? [], transcript: transcript ?? undefined } : undefined;

export const PAGE = 20;
const POST_SELECT =
  '*, author:pulse_profiles!pulse_posts_author_id_fkey(*), flames:pulse_flames(count), comments:pulse_comments(count), mirror:mirror_of(id, text, question, author:pulse_profiles!pulse_posts_author_id_fkey(name))';

type PostRow = {
  id: string; author_id: string; text: string | null; media_paths: string[]; voice_path: string | null; voice_duration: number | null;
  voice_peaks: number[] | null; transcript: string | null; poll: { question: string; options: string[] } | null; question: string | null;
  community: string | null; place: string | null; expires_at: string | null; created_at: string; is_chain: boolean;
  author: Profile; flames: { count: number }[]; comments: { count: number }[];
  video_path: string | null; video_duration: number | null;
  mirror: { id: string; text: string | null; question: string | null; author: { name: string } | null } | null;
};

const toPost = (r: PostRow, feed: FeedKey): Post => ({
    id: r.id,
    author: toUser(r.author),
    minutesAgo: Math.max(0, Math.round((Date.now() - new Date(r.created_at).getTime()) / 60000)),
    place: r.place ?? undefined,
    community: r.community ?? undefined,
    text: r.text ?? undefined,
    images: r.media_paths.length ? r.media_paths.map(mediaUrl) : undefined,
    voice: voiceOf(r.voice_path, r.voice_duration, r.voice_peaks, r.transcript),
    poll: r.poll ? { question: r.poll.question, options: r.poll.options.map((label) => ({ label, votes: 0 })) } : undefined,
    question: r.question ? { prompt: r.question, answers: r.comments[0]?.count ?? 0, voices: 0 } : undefined,
    ephemeralHoursLeft: r.expires_at ? Math.max(1, Math.round((new Date(r.expires_at).getTime() - Date.now()) / 3600000)) : undefined,
    stats: { flames: r.flames[0]?.count ?? 0, comments: r.comments[0]?.count ?? 0, listens: 0 },
    feeds: [feed],
    real: true,
    authorId: r.author_id,
    createdAt: r.created_at,
    chain: r.is_chain,
    video: r.video_path ? { url: mediaUrl(r.video_path), duration: r.video_duration ?? 0 } : undefined,
    mirrorOf: r.mirror ? { id: r.mirror.id, text: r.mirror.text ?? r.mirror.question ?? '', authorName: r.mirror.author?.name ?? '' } : null,
    authorHandle: r.author.handle,
  });

/** Fills poll results (vote counts and my vote) for the posts that carry a poll. */
async function withPolls(posts: Post[], me: string): Promise<Post[]> {
  const ids = posts.filter((p) => p.poll).map((p) => p.id);
  if (!ids.length) return posts;
  const { data } = await supabase.from('pulse_poll_votes').select('post_id, user_id, option_index').in('post_id', ids);
  return posts.map((p) => {
    if (!p.poll) return p;
    const votes = (data ?? []).filter((v) => v.post_id === p.id);
    return {
      ...p,
      poll: {
        ...p.poll,
        options: p.poll.options.map((o, i) => ({ ...o, votes: votes.filter((v) => v.option_index === i).length })),
        myVote: votes.find((v) => v.user_id === me)?.option_index ?? null,
      },
    };
  });
}

export async function vote(me: string, postId: string, option: number) {
  const { error } = await supabase.from('pulse_poll_votes').insert({ post_id: postId, user_id: me, option_index: option });
  if (error && error.code !== '23505') throw error;
}

/** Feed from the database, newest first. "following" keeps people you follow plus yourself. */
export async function fetchFeed(feed: FeedKey, me: string, before?: string): Promise<{ posts: Post[]; lit: Set<string> }> {
  let q = supabase
    .from('pulse_posts')
    .select(POST_SELECT)
    .order('created_at', { ascending: false })
    .limit(PAGE);
  if (before) q = q.lt('created_at', before);
  if (feed === 'following') {
    const { data: f } = await supabase.from('pulse_follows').select('followee_id').eq('follower_id', me);
    q = q.in('author_id', [me, ...(f ?? []).map((r) => r.followee_id as string)]);
  }
  if (feed === 'passions') {
    // posts from the communities you joined
    const { data: mine } = await supabase.from('pulse_community_members').select('community_id').eq('user_id', me);
    q = q.in('community_id', (mine ?? []).map((r) => r.community_id as string).concat('00000000-0000-0000-0000-000000000000'));
  }
  const { data, error } = await q;
  if (error) throw error;
  const rows = (data ?? []) as unknown as PostRow[];
  await signMedia(rows.flatMap((r) => [...r.media_paths, r.voice_path, r.video_path, r.author.avatar_path]));
  const ids = rows.map((r) => r.id);
  const lit = new Set<string>();
  if (ids.length) {
    const { data: mine } = await supabase.from('pulse_flames').select('post_id').eq('user_id', me).in('post_id', ids);
    (mine ?? []).forEach((r) => lit.add(r.post_id as string));
  }
  const posts = await withPolls(rows.map((r) => toPost(r, feed)), me);
  return { posts, lit };
}

export async function fetchCommunityPosts(communityId: string, me: string): Promise<{ posts: Post[]; lit: Set<string> }> {
  const { data, error } = await supabase
    .from('pulse_posts')
    .select(POST_SELECT)
    .eq('community_id', communityId)
    .order('created_at', { ascending: false })
    .limit(PAGE);
  if (error) throw error;
  const rows = (data ?? []) as unknown as PostRow[];
  await signMedia(rows.flatMap((r) => [...r.media_paths, r.voice_path, r.video_path, r.author.avatar_path]));
  const lit = new Set<string>();
  if (rows.length) {
    const { data: mine } = await supabase.from('pulse_flames').select('post_id').eq('user_id', me).in('post_id', rows.map((r) => r.id));
    (mine ?? []).forEach((r) => lit.add(r.post_id as string));
  }
  return { posts: await withPolls(rows.map((r) => toPost(r, 'passions')), me), lit };
}

export async function fetchPost(id: string, me: string): Promise<{ post: Post; lit: boolean } | null> {
  const { data, error } = await supabase
    .from('pulse_posts')
    .select(POST_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const row = data as unknown as PostRow;
  await signMedia([...row.media_paths, row.voice_path, row.video_path, row.author.avatar_path]);
  const { data: mine } = await supabase.from('pulse_flames').select('post_id').eq('user_id', me).eq('post_id', id);
  const [post] = await withPolls([toPost(row, 'foryou')], me);
  return { post, lit: !!mine?.length };
}

export async function setFlame(postId: string, me: string, on: boolean) {
  const t = supabase.from('pulse_flames');
  const { error } = on ? await t.insert({ post_id: postId, user_id: me }) : await t.delete().eq('post_id', postId).eq('user_id', me);
  if (error && error.code !== '23505') throw error;
}

/** Upload a local file (file://, blob: or data: URI) into the user's own folder; returns its storage path. */
export async function uploadMedia(me: string, uri: string, kind: 'image' | 'audio' | 'video', contentType: string) {
  const ext = contentType.split('/')[1]?.replace('mpeg', 'mp3').replace('x-m4a', 'm4a').replace('quicktime', 'mov').replace('mp4', kind === 'audio' ? 'm4a' : 'mp4') || 'bin';
  const path = `${me}/${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const body = await (await fetch(uri)).arrayBuffer();
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, body, { contentType, upsert: false });
  if (error) throw error;
  return path;
}

export type NewPost = {
  text?: string;
  images?: { uri: string; type: string }[];
  voice?: { uri: string; type: string; duration: number; peaks: number[]; transcript?: string };
  poll?: { question: string; options: string[] };
  ephemeral?: boolean;
  community?: string;
  communityId?: string;
  chain?: boolean;
  video?: { uri: string; type: string; duration: number };
  mirrorOf?: string;
};

export async function createPost(me: string, p: NewPost) {
  const media_paths: string[] = [];
  for (const img of p.images ?? []) media_paths.push(await uploadMedia(me, img.uri, 'image', img.type));
  const voice_path = p.voice ? await uploadMedia(me, p.voice.uri, 'audio', p.voice.type) : null;
  const video_path = p.video ? await uploadMedia(me, p.video.uri, 'video', p.video.type) : null;
  const { error } = await supabase.from('pulse_posts').insert({
    video_path,
    video_duration: p.video?.duration ?? null,
    mirror_of: p.mirrorOf ?? null,
    author_id: me,
    text: p.text?.trim() || null,
    media_paths,
    voice_path,
    voice_duration: p.voice?.duration ?? null,
    voice_peaks: p.voice?.peaks ?? null,
    transcript: p.voice?.transcript ?? null,
    poll: p.poll ?? null,
    community: p.community ?? null,
    community_id: p.communityId ?? null,
    expires_at: p.ephemeral ? new Date(Date.now() + 24 * 3600 * 1000).toISOString() : null,
    is_chain: !!p.chain && !!voice_path,
  });
  if (error) throw error;
}

export async function deletePost(id: string) {
  const { error } = await supabase.from('pulse_posts').delete().eq('id', id);
  if (error) throw error;
}

export type Comment = { id: string; parentId: string | null; author: User; authorId: string; text?: string; voice?: Voice; image?: string; isEcho: boolean; minutesAgo: number };

export async function fetchComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('pulse_comments')
    .select('*, author:pulse_profiles!pulse_comments_author_id_fkey(*)')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  await signMedia((data ?? []).flatMap((r) => [r.voice_path as string | null, r.media_path as string | null, (r.author as Profile).avatar_path]));
  return (data ?? []).map((r) => ({
    id: r.id as string,
    image: r.media_path ? mediaUrl(r.media_path as string) : undefined,
    parentId: (r.parent_id as string) ?? null,
    author: toUser(r.author as Profile),
    authorId: r.author_id as string,
    text: (r.text as string) ?? undefined,
    voice: voiceOf(r.voice_path as string | null, r.voice_duration as number | null, r.voice_peaks as number[] | null, r.transcript as string | null),
    isEcho: !!r.is_echo,
    minutesAgo: Math.max(0, Math.round((Date.now() - new Date(r.created_at as string).getTime()) / 60000)),
  }));
}

export async function addComment(me: string, postId: string, c: { text?: string; voice?: NewPost['voice']; image?: { uri: string; type: string }; parentId?: string | null }) {
  const voice_path = c.voice ? await uploadMedia(me, c.voice.uri, 'audio', c.voice.type) : null;
  const media_path = c.image ? await uploadMedia(me, c.image.uri, 'image', c.image.type) : null;
  const { error } = await supabase.from('pulse_comments').insert({
    post_id: postId,
    author_id: me,
    parent_id: c.parentId ?? null,
    text: c.text?.trim() || null,
    media_path,
    voice_path,
    voice_duration: c.voice?.duration ?? null,
    voice_peaks: c.voice?.peaks ?? null,
    transcript: c.voice?.transcript ?? null,
    is_echo: !!c.voice && !c.text && !c.image && (c.voice.duration ?? 99) <= 6,
  });
  if (error) throw error;
}

export type ProfilePatch = Partial<Pick<Profile, 'name' | 'bio' | 'mood' | 'tint' | 'passions' | 'avatar_path' | 'banner_path' | 'theme' | 'voice_bio_path' | 'voice_bio_duration' | 'voice_bio_peaks'>>;

export async function updateProfile(me: string, patch: ProfilePatch) {
  const { error } = await supabase.from('pulse_profiles').update(patch).eq('id', me);
  if (error) throw error;
}

export async function fetchProfileStats(id: string) {
  const [posts, followers, following] = await Promise.all([
    supabase.from('pulse_posts').select('id', { count: 'exact', head: true }).eq('author_id', id),
    supabase.from('pulse_follows').select('follower_id', { count: 'exact', head: true }).eq('followee_id', id),
    supabase.from('pulse_follows').select('followee_id', { count: 'exact', head: true }).eq('follower_id', id),
  ]);
  return { posts: posts.count ?? 0, followers: followers.count ?? 0, following: following.count ?? 0 };
}

export async function fetchUserPosts(id: string, me: string): Promise<{ posts: Post[]; lit: Set<string> }> {
  const { data, error } = await supabase
    .from('pulse_posts')
    .select(POST_SELECT)
    .eq('author_id', id)
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  const rows = (data ?? []) as unknown as PostRow[];
  await signMedia(rows.flatMap((r) => [...r.media_paths, r.voice_path, r.video_path, r.author.avatar_path]));
  const lit = new Set<string>();
  if (rows.length) {
    const { data: mine } = await supabase.from('pulse_flames').select('post_id').eq('user_id', me).in('post_id', rows.map((r) => r.id));
    (mine ?? []).forEach((r) => lit.add(r.post_id as string));
  }
  return { posts: await withPolls(rows.map((r) => toPost(r, 'foryou')), me), lit };
}

export async function fetchProfileByHandle(handle: string): Promise<Profile | null> {
  const { data } = await supabase.from('pulse_profiles').select('*').eq('handle', handle.toLowerCase()).maybeSingle();
  const p = (data as Profile) ?? null;
  if (p) await signMedia([p.avatar_path, p.voice_bio_path, p.banner_path]);
  return p;
}

export async function isFollowing(me: string, other: string) {
  const { count } = await supabase.from('pulse_follows').select('follower_id', { count: 'exact', head: true }).eq('follower_id', me).eq('followee_id', other);
  return (count ?? 0) > 0;
}

export async function setFollow(me: string, other: string, on: boolean) {
  const t = supabase.from('pulse_follows');
  const { error } = on ? await t.insert({ follower_id: me, followee_id: other }) : await t.delete().eq('follower_id', me).eq('followee_id', other);
  if (error && error.code !== '23505') throw error;
}

export type Answer = { id: string; author: User; authorId: string; authorHandle: string; text?: string; voice?: Voice; mine: boolean };
export type DailyQuestion = { day: string; prompt: string; count: number; answered: boolean };

export async function fetchQuestion(): Promise<DailyQuestion | null> {
  const [{ data: q }, { data: count }] = await Promise.all([supabase.rpc('pulse_question_of_day'), supabase.rpc('pulse_answers_count')]);
  const row = (q as { day: string; prompt: string }[] | null)?.[0];
  if (!row) return null;
  const { data: answered } = await supabase.rpc('pulse_answered', { d: row.day });
  return { day: row.day, prompt: row.prompt, count: (count as number) ?? 0, answered: !!answered };
}

/** Answers of the day (the database only returns them once you have answered). */
export async function fetchAnswers(day: string, me: string): Promise<Answer[]> {
  const { data, error } = await supabase
    .from('pulse_answers')
    .select('*, author:pulse_profiles!pulse_answers_author_id_fkey(*)')
    .eq('day', day)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  await signMedia((data ?? []).flatMap((r) => [r.voice_path as string | null, (r.author as Profile).avatar_path]));
  return (data ?? []).map((r) => ({
    id: r.id as string,
    author: toUser(r.author as Profile),
    authorId: r.author_id as string,
    authorHandle: (r.author as Profile).handle,
    text: (r.text as string) ?? undefined,
    voice: voiceOf(r.voice_path as string | null, r.voice_duration as number | null, r.voice_peaks as number[] | null, r.transcript as string | null),
    mine: r.author_id === me,
  }));
}

export async function answerQuestion(me: string, a: { text?: string; voice?: NewPost['voice'] }) {
  const voice_path = a.voice ? await uploadMedia(me, a.voice.uri, 'audio', a.voice.type) : null;
  const { error } = await supabase.from('pulse_answers').insert({
    author_id: me,
    text: a.text?.trim() || null,
    voice_path,
    voice_duration: a.voice?.duration ?? null,
    voice_peaks: a.voice?.peaks ?? null,
    transcript: a.voice?.transcript ?? null,
  });
  if (error) throw error;
}

export async function createProfile(me: string, name: string, handle: string, tint: string[], birthDate: string) {
  const { error } = await supabase.from('pulse_profiles').insert({ id: me, name: name.trim(), handle: handle.trim().toLowerCase(), tint, birth_date: birthDate });
  if (error) throw error;
}
