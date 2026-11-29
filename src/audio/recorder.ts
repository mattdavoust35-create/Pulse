import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

export type Recording = { uri: string; type: string; duration: number; peaks: number[]; transcript?: string };

// On the web, prefer MP4/AAC (plays everywhere, iPhone included); fall back to WebM.
const WEB_MIME =
  Platform.OS === 'web' && typeof MediaRecorder !== 'undefined'
    ? ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((m) => MediaRecorder.isTypeSupported(m)) ?? 'audio/webm'
    : 'audio/webm';

type SpeechRec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: (() => void) | null };

/** Free transcription from the browser's own speech recognition (Chrome, Safari, Edge). */
export const canTranscribe = Platform.OS === 'web' && typeof window !== 'undefined' && !!((window as unknown as Record<string, unknown>).SpeechRecognition || (window as unknown as Record<string, unknown>).webkitSpeechRecognition);

function makeRecognizer(): SpeechRec | null {
  if (!canTranscribe) return null;
  const w = window as unknown as Record<string, new () => SpeechRec>;
  const R = w.SpeechRecognition || w.webkitSpeechRecognition;
  try {
    const r = new R();
    r.lang = 'fr-FR';
    r.continuous = true;
    r.interimResults = false;
    return r;
  } catch {
    return null;
  }
}
const MAX_SECONDS = 120;

/**
 * Real microphone recording. While recording, `levels` holds the live loudness (0..1) read from
 * the microphone; when stopped, the clip comes back with its duration and a 48-bar waveform.
 */
export function useVoiceRecorder(maxSeconds = MAX_SECONDS) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true, web: { mimeType: WEB_MIME, bitsPerSecond: 64000 } });
  const recog = useRef<SpeechRec | null>(null);
  const words = useRef<string[]>([]);
  const state = useAudioRecorderState(recorder, 80);
  const samples = useRef<number[]>([]);
  const [levels, setLevels] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // metering is in dBFS (about -60 = silence, 0 = loudest); map it to 0..1
  useEffect(() => {
    if (!state.isRecording) return;
    const db = state.metering;
    const v = typeof db === 'number' ? Math.max(0.06, Math.min(1, (db + 55) / 50)) : 0.15 + Math.random() * 0.5;
    samples.current.push(v);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sampling the microphone level reported by the recorder
    setLevels((l) => [...l.slice(-39), v]);
  }, [state.durationMillis, state.isRecording, state.metering]);

  const start = useCallback(async () => {
    setError(null);
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) {
      setError('Autorise le micro pour enregistrer un vocal.');
      return false;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    samples.current = [];
    setLevels([]);
    await recorder.prepareToRecordAsync();
    recorder.record();
    // live transcription in parallel (best effort: silently skipped when unavailable)
    words.current = [];
    recog.current = makeRecognizer();
    if (recog.current) {
      recog.current.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) words.current.push(e.results[i][0].transcript.trim());
      };
      recog.current.onerror = () => {};
      try {
        recog.current.start();
      } catch {}
    }
    return true;
  }, [recorder]);

  const stop = useCallback(async (): Promise<Recording | null> => {
    setBusy(true);
    try {
      const duration = (recorder.getStatus().durationMillis || state.durationMillis) / 1000;
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (recog.current) {
        try {
          recog.current.stop();
        } catch {}
        // the last sentence arrives just after stop()
        await new Promise((r) => setTimeout(r, 700));
        recog.current = null;
      }
      const uri = recorder.uri;
      if (!uri || duration < 0.6) return null;
      const transcript = words.current.join(' ').replace(/\s+/g, ' ').trim();
      return {
        uri,
        type: Platform.OS === 'web' ? WEB_MIME.split(';')[0] : 'audio/mp4',
        duration: Math.round(duration * 10) / 10,
        peaks: toPeaks(samples.current, 48),
        transcript: transcript ? transcript.charAt(0).toUpperCase() + transcript.slice(1) : undefined,
      };
    } finally {
      setBusy(false);
    }
  }, [recorder, state.durationMillis]);

  const cancel = useCallback(async () => {
    try {
      recog.current?.stop();
    } catch {}
    recog.current = null;
    if (recorder.isRecording) await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    samples.current = [];
    setLevels([]);
  }, [recorder]);

  const seconds = state.durationMillis / 1000;
  const tooLong = state.isRecording && seconds >= maxSeconds;
  return { recording: state.isRecording, seconds, levels, start, stop, cancel, error, busy, tooLong, maxSeconds };
}

function toPeaks(src: number[], n: number) {
  if (!src.length) return Array.from({ length: n }, () => 0.3);
  return Array.from({ length: n }, (_, i) => {
    const a = Math.floor((i * src.length) / n);
    const b = Math.max(a + 1, Math.floor(((i + 1) * src.length) / n));
    let m = 0;
    for (let k = a; k < b && k < src.length; k++) m = Math.max(m, src[k]);
    return Math.round(m * 100) / 100;
  });
}
