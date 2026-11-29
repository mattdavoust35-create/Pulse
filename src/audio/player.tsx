import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import type { User, Voice } from '@/data/types';

export type Track = { id: string; voice: Voice; author: User; title: string };

type Ctx = {
  track: Track | null;
  playing: boolean;
  position: number; // seconds
  duration: number;
  toggle: (t: Track) => void;
  seek: (fraction: number) => void;
  stop: () => void;
  /** Play several clips one after another (e.g. every voice comment of a post). */
  playQueue: (tracks: Track[], label?: string) => void;
  queueLeft: number;
  queueLabel: string | null;
  next: () => void;
  rate: number;
  cycleRate: () => void;
};

const PlayerCtx = createContext<Ctx | null>(null);

/**
 * One app-wide audio player. It lives above the navigator, so a voice post keeps
 * playing while the user moves between tabs; the floating mini player controls it.
 */
export function PlayerProvider({ children }: { children: ReactNode }) {
  const player = useAudioPlayer(null, { updateInterval: 100 });
  const status = useAudioPlayerStatus(player);
  const [track, setTrack] = useState<Track | null>(null);
  const trackRef = useRef<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueLabel, setQueueLabel] = useState<string | null>(null);
  const [rate, setRate] = useState(1);
  const rateRef = useRef(1);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
  }, []);

  const load = useCallback(
    (t: Track) => {
      trackRef.current = t;
      setTrack(t);
      player.replace(t.voice.src);
      applyRate(player, rateRef.current);
      player.play();
    },
    [player],
  );

  useEffect(() => {
    if (!status.didJustFinish) return;
    if (queue.length) {
      const [next, ...rest] = queue;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to the player's "finished" event to start the next clip
      setQueue(rest);
      load(next);
    } else player.seekTo(0).catch(() => {});
  }, [status.didJustFinish, player, queue, load]);

  const toggle = useCallback(
    (t: Track) => {
      if (trackRef.current?.id === t.id) {
        if (player.playing) player.pause();
        else player.play();
        return;
      }
      setQueue([]);
      setQueueLabel(null);
      load(t);
    },
    [player, load],
  );

  const playQueue = useCallback(
    (tracks: Track[], label?: string) => {
      if (!tracks.length) return;
      const [first, ...rest] = tracks;
      setQueue(rest);
      setQueueLabel(label ?? null);
      load(first);
    },
    [load],
  );

  const next = useCallback(() => {
    if (!queue.length) return;
    const [nextTrack, ...rest] = queue;
    setQueue(rest);
    load(nextTrack);
  }, [queue, load]);

  const cycleRate = useCallback(() => {
    const r = rateRef.current === 1 ? 1.5 : rateRef.current === 1.5 ? 2 : 1;
    rateRef.current = r;
    setRate(r);
    applyRate(player, r);
  }, [player]);

  const seek = useCallback(
    (f: number) => {
      const d = status.duration || trackRef.current?.voice.duration || 0;
      player.seekTo(Math.max(0, Math.min(1, f)) * d).catch(() => {});
    },
    [player, status.duration],
  );

  const stop = useCallback(() => {
    player.pause();
    trackRef.current = null;
    setQueue([]);
    setQueueLabel(null);
    setTrack(null);
  }, [player]);

  const value = useMemo<Ctx>(
    () => ({
      track,
      playing: !!track && status.playing,
      position: track ? status.currentTime : 0,
      duration: track ? status.duration || track.voice.duration : 0,
      toggle,
      seek,
      stop,
      playQueue,
      queueLeft: queue.length,
      queueLabel,
      next,
      rate,
      cycleRate,
    }),
    [track, status.playing, status.currentTime, status.duration, toggle, seek, stop, playQueue, queue.length, queueLabel, next, rate, cycleRate],
  );

  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}

function applyRate(player: { playbackRate: number; shouldCorrectPitch: boolean }, r: number) {
  try {
    player.shouldCorrectPitch = true;
    player.playbackRate = r;
  } catch {}
}

export function usePlayer() {
  const c = useContext(PlayerCtx);
  if (!c) throw new Error('usePlayer must be used inside PlayerProvider');
  return c;
}

/** Progress state of one specific clip (0 when another clip is loaded). */
export function useTrackProgress(id: string) {
  const p = usePlayer();
  const current = p.track?.id === id;
  return {
    current,
    playing: current && p.playing,
    progress: current && p.duration ? p.position / p.duration : 0,
    position: current ? p.position : 0,
  };
}

export function fmt(sec: number) {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
