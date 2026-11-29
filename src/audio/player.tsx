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

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
  }, []);

  useEffect(() => {
    if (status.didJustFinish) player.seekTo(0).catch(() => {});
  }, [status.didJustFinish, player]);

  const toggle = useCallback(
    (t: Track) => {
      if (trackRef.current?.id === t.id) {
        if (player.playing) player.pause();
        else player.play();
        return;
      }
      trackRef.current = t;
      setTrack(t);
      player.replace(t.voice.src);
      player.play();
    },
    [player],
  );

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
    }),
    [track, status.playing, status.currentTime, status.duration, toggle, seek, stop],
  );

  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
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
