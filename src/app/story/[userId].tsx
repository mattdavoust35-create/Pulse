import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePlayer } from '@/audio/player';
import { Avatar } from '@/components/ui/avatar';
import { Icon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/toast';
import { Waveform } from '@/components/ui/waveform';
import { useSession } from '@/lib/session';
import { deleteStory, fetchStoryGroups, markStorySeen, storyViewers, type StoryGroup } from '@/lib/stories';
import { color, font, gradient } from '@/theme/tokens';

const STILL_MS = 6000;

/** Full-screen story viewer: progress bars, tap right/left, auto-advance, then the next person. */
export default function StoryViewer() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { session } = useSession();
  const me = session?.user.id ?? '';
  const { toggle, stop, track, position, duration } = usePlayer();
  const [groups, setGroups] = useState<StoryGroup[] | null>(null);
  const [g, setG] = useState(0);
  const [i, setI] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [viewers, setViewers] = useState<string[] | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    fetchStoryGroups(me)
      .then((gs) => {
        const start = Math.max(0, gs.findIndex((x) => x.userId === userId));
        setGroups(gs);
        setG(start);
        const firstUnseen = gs[start]?.stories.findIndex((s) => !s.seen) ?? 0;
        setI(firstUnseen > 0 ? firstUnseen : 0);
      })
      .catch(() => setGroups([]));
  }, [me, userId]);

  const group = groups?.[g];
  const story = group?.stories[i];
  const close = useCallback(() => {
    stop();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, [stop]);

  const next = useCallback(() => {
    if (!groups || !group) return;
    if (i + 1 < group.stories.length) setI(i + 1);
    else if (g + 1 < groups.length) {
      setG(g + 1);
      setI(0);
    } else close();
  }, [groups, group, i, g, close]);
  const nextRef = useRef(next);
  useEffect(() => {
    nextRef.current = next;
  }, [next]);
  const prev = () => {
    if (i > 0) setI(i - 1);
    else if (g > 0) {
      setG(g - 1);
      setI(0);
    }
  };

  // play / time the current story and mark it seen
  useEffect(() => {
    if (!story || !group) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new story starts from zero
    setElapsed(0);
    setViewers(null);
    if (!group.mine && !story.seen) markStorySeen(me, story.id).catch(() => {});
    if (group.mine) storyViewers(story.id).then(setViewers).catch(() => {});
    if (story.voice) {
      toggle({ id: 'story-' + story.id, voice: story.voice, author: group.user, title: 'Story de ' + group.user.name });
      return;
    }
    const t0 = Date.now();
    timer.current = setInterval(() => {
      const e = Date.now() - t0;
      setElapsed(e);
      if (e >= STILL_MS && timer.current) {
        clearInterval(timer.current);
        nextRef.current();
      }
    }, 100);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  const voiceDone = !!story?.voice && track?.id === 'story-' + story.id && duration > 0 && position >= duration - 0.15;
  useEffect(() => {
    if (voiceDone) nextRef.current();
  }, [voiceDone]);

  if (!groups) return <View style={styles.root}><ActivityIndicator color={color.orange} style={{ marginTop: 200 }} /></View>;
  if (!group || !story)
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center', gap: 12 }]}>
        <Text style={styles.white}>Plus de story à voir pour l’instant.</Text>
        <Pressable onPress={close} style={styles.pill}><Text style={styles.white}>Fermer</Text></Pressable>
      </View>
    );

  const progress = story.voice ? (track?.id === 'story-' + story.id && duration ? position / duration : 0) : elapsed / STILL_MS;

  return (
    <View style={styles.root}>
      {story.image ? (
        <Image source={{ uri: story.image }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <LinearGradient colors={story.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      )}
      <LinearGradient colors={['rgba(0,0,0,0.55)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.5)']} locations={[0, 0.2, 0.75, 1]} style={StyleSheet.absoluteFill} />

      <View style={[styles.center]}>
        {story.kind === 'text' ? <Text style={styles.big}>{story.text}</Text> : null}
        {story.voice ? (
          <View style={{ alignItems: 'center', gap: 18, width: '100%', paddingHorizontal: 28 }}>
            <Avatar user={group.user} size={120} ring="story" speaking />
            <View style={{ width: '100%', height: 60 }}>
              <Waveform peaks={story.voice.peaks} progress={progress} active height={56} bars={36} idleColor="rgba(255,255,255,0.35)" />
            </View>
            {story.voice.transcript ? <Text style={styles.transcript}>« {story.voice.transcript} »</Text> : null}
          </View>
        ) : null}
      </View>
      {story.kind === 'photo' && story.text ? <Text style={[styles.caption, { bottom: insets.bottom + 40 }]}>{story.text}</Text> : null}

      {/* tap zones */}
      <View style={styles.zones}>
        <Pressable style={{ flex: 1 }} onPress={prev} accessibilityLabel="Story précédente" />
        <Pressable style={{ flex: 2 }} onPress={next} accessibilityLabel="Story suivante" />
      </View>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.bars}>
          {group.stories.map((s, k) => (
            <View key={s.id} style={styles.bar}>
              <LinearGradient colors={gradient.warm} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: '100%', width: `${(k < i ? 1 : k === i ? Math.min(1, progress) : 0) * 100}%` }} />
            </View>
          ))}
        </View>
        <View style={styles.head}>
          <Avatar user={group.user} size={34} />
          <Text style={styles.name}>{group.mine ? 'Ta story' : group.user.name}</Text>
          <Text style={styles.time}>{story.age}</Text>
          <View style={{ flex: 1 }} />
          {group.mine ? (
            <Pressable
              accessibilityLabel="Supprimer la story"
              onPress={async () => {
                await deleteStory(story.id).catch(() => toast('Suppression impossible'));
                close();
              }}
              style={styles.icon}>
              <Text style={styles.white}>Supprimer</Text>
            </Pressable>
          ) : null}
          <Pressable accessibilityLabel="Fermer" onPress={close} style={styles.icon}>
            <Icon.Close size={22} />
          </Pressable>
        </View>
      </View>
      {group.mine && viewers ? (
        <Text style={[styles.viewers, { bottom: insets.bottom + 14 }]}>{viewers.length ? `Vu par ${viewers.slice(0, 5).join(', ')}${viewers.length > 5 ? ` et ${viewers.length - 5} autres` : ''}` : 'Personne ne l’a encore vue'}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  center: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  big: { fontFamily: font.display, fontSize: 30, lineHeight: 38, color: '#fff', textAlign: 'center', paddingHorizontal: 28 },
  transcript: { fontFamily: font.body, fontSize: 16, color: '#fff', textAlign: 'center', fontStyle: 'italic' },
  caption: { position: 'absolute', left: 20, right: 20, fontFamily: font.bodySemi, fontSize: 17, color: '#fff', textAlign: 'center' },
  zones: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row' },
  top: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 10, gap: 10 },
  bars: { flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.35)', overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontFamily: font.bodySemi, fontSize: 15, color: '#fff' },
  time: { fontFamily: font.bodyMedium, fontSize: 13, color: 'rgba(255,255,255,0.7)' },
  icon: { height: 40, minWidth: 40, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  white: { fontFamily: font.bodySemi, fontSize: 14, color: '#fff' },
  pill: { height: 44, paddingHorizontal: 20, borderRadius: 22, justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  viewers: { position: 'absolute', left: 20, right: 20, textAlign: 'center', fontFamily: font.bodyMedium, fontSize: 13, color: '#fff' },
});
