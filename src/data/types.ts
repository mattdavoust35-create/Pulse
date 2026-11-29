import type { ImageSource } from 'expo-image';

export type User = {
  id: string;
  name: string;
  handle: string;
  tint: readonly [string, string];
  photo?: ImageSource;
  verified?: boolean;
  city?: string;
};

export type Voice = {
  src: number | { uri: string }; // bundled sample asset, or a Supabase Storage URL
  duration: number; // seconds
  peaks: number[]; // 0..1, measured from the file
  transcript?: string;
};

export type SceneKey = 'chantier' | 'lac' | 'run' | 'moto' | 'atelier' | 'cuisine';
export type FeedKey = 'foryou' | 'following' | 'nearby' | 'passions';

export type Post = {
  id: string;
  author: User;
  minutesAgo: number;
  place?: string;
  community?: string;
  text?: string;
  media?: SceneKey[]; // sample illustrations: 1 = photo, 2+ = carousel
  images?: string[]; // real photo URLs
  real?: boolean; // comes from the database (not sample data)
  authorId?: string;
  createdAt?: string;
  chain?: boolean; // voice chain: others add their voice, listened in a row
  video?: { url: string; duration: number };
  mirrorOf?: { id: string; text: string; authorName: string } | null;
  authorHandle?: string;
  voice?: Voice;
  poll?: { question: string; options: { label: string; votes: number }[]; myVote?: number | null };
  question?: { prompt: string; answers: number; voices: number };
  live?: { title: string; listeners: number; speakers: User[] };
  ephemeralHoursLeft?: number;
  stats: { flames: number; comments: number; listens: number };
  feeds: FeedKey[];
};
