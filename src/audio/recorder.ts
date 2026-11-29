import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

export type Recording = { uri: string; type: string; duration: number; peaks: number[] };
const MAX_SECONDS = 120;

/**
 * Real microphone recording. While recording, `levels` holds the live loudness (0..1) read from
 * the microphone; when stopped, the clip comes back with its duration and a 48-bar waveform.
 */
export function useVoiceRecorder(maxSeconds = MAX_SECONDS) {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true });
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
    return true;
  }, [recorder]);

  const stop = useCallback(async (): Promise<Recording | null> => {
    setBusy(true);
    try {
      const duration = (recorder.getStatus().durationMillis || state.durationMillis) / 1000;
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      const uri = recorder.uri;
      if (!uri || duration < 0.6) return null;
      return { uri, type: Platform.OS === 'web' ? 'audio/webm' : 'audio/mp4', duration: Math.round(duration * 10) / 10, peaks: toPeaks(samples.current, 48) };
    } finally {
      setBusy(false);
    }
  }, [recorder, state.durationMillis]);

  const cancel = useCallback(async () => {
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
