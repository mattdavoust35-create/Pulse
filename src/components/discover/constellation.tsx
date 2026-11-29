import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, RadialGradient, Stop, Text as SvgText } from 'react-native-svg';

import type { Constellation as Data } from '@/lib/communities';
import { color, font } from '@/theme/tokens';

type Placed = Data['nodes'][number] & { x: number; y: number; r: number };

/**
 * The organic universe: each community is a glowing bubble, sized by recent activity
 * (posts, distinct voices, replies), linked to the communities that share members.
 * Laid out once with a tiny force simulation; tap a bubble to enter.
 */
export function Constellation({ data }: { data: Data }) {
  const [w, setW] = useState(0);
  const h = Math.max(380, Math.min(520, w * 1.1));
  const placed = useMemo(() => (w ? layout(data, w, h) : []), [data, w, h]);
  const byId = new Map(placed.map((p) => [p.id, p]));
  const maxW = Math.max(1, ...data.edges.map((e) => e.w));

  const breathe = useSharedValue(0);
  useEffect(() => {
    breathe.value = withRepeat(withTiming(1, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [breathe]);
  const glow = useAnimatedStyle(() => ({ opacity: 0.6 + breathe.value * 0.4 }));

  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: h }}>
      {w ? (
        <Animated.View style={[StyleSheet.absoluteFill, glow]}>
          <Svg width={w} height={h}>
            <Defs>
              {placed.map((n) => (
                <RadialGradient key={n.id} id={'g' + n.id} cx="35%" cy="30%" r="75%">
                  <Stop offset="0" stopColor={n.colors[0] ?? '#FF7A1A'} stopOpacity={1} />
                  <Stop offset="1" stopColor={n.colors[1] ?? '#8B5CF6'} stopOpacity={0.9} />
                </RadialGradient>
              ))}
            </Defs>
            {data.edges.map((e) => {
              const a = byId.get(e.s);
              const b = byId.get(e.t);
              if (!a || !b) return null;
              return <Line key={e.s + e.t} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#FFB23F" strokeOpacity={0.12 + 0.4 * (e.w / maxW)} strokeWidth={1 + 2 * (e.w / maxW)} />;
            })}
            {placed.map((n) => (
              <G key={n.id} onPress={() => router.push({ pathname: '/c/[slug]', params: { slug: n.slug } })}>
                <Circle cx={n.x} cy={n.y} r={n.r + 10} fill={n.colors[0] ?? '#FF7A1A'} fillOpacity={0.12} />
                <Circle cx={n.x} cy={n.y} r={n.r} fill={`url(#g${n.id})`} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={1.5} />
                <SvgText x={n.x} y={n.y + n.r + 17} fill={color.text} fontSize={13} fontFamily={font.bodySemi} textAnchor="middle">
                  {n.name}
                </SvgText>
                {n.posts7 ? (
                  <SvgText x={n.x} y={n.y + 5} fill="#fff" fontSize={14} fontFamily={font.display} textAnchor="middle">
                    {n.posts7}
                  </SvgText>
                ) : null}
              </G>
            ))}
          </Svg>
        </Animated.View>
      ) : null}
      {w && !data.nodes.length ? <Text style={styles.empty}>L’univers est encore vide.</Text> : null}
    </View>
  );
}

function layout(data: Data, w: number, h: number): Placed[] {
  const maxScore = Math.max(0, ...data.nodes.map((n) => n.score));
  // bubble size: an even base so a quiet universe still reads well, plus up to 22 px of activity
  const base = Math.max(20, Math.min(32, w / 14));
  const radius = (score: number) => base + (maxScore > 0 ? 22 * (score / maxScore) : 0);
  // deterministic start on a spiral, then repulsion + springs along shared members + gravity
  const nodes: Placed[] = data.nodes.map((n, i) => {
    const a = i * 2.4;
    const d = 30 + i * 18;
    return { ...n, x: w / 2 + Math.cos(a) * d, y: h / 2 + Math.sin(a) * d, r: radius(n.score) };
  });
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  for (let it = 0; it < 260; it++) {
    const fx = nodes.map(() => 0);
    const fy = nodes.map(() => 0);
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const min = nodes[i].r + nodes[j].r + 58;
        const push = dist < min ? (min - dist) * 0.5 : 900 / (dist * dist);
        fx[i] -= (dx / dist) * push;
        fy[i] -= (dy / dist) * push;
        fx[j] += (dx / dist) * push;
        fy[j] += (dy / dist) * push;
      }
    for (const e of data.edges) {
      const i = idx.get(e.s);
      const j = idx.get(e.t);
      if (i === undefined || j === undefined) continue;
      const dx = nodes[j].x - nodes[i].x;
      const dy = nodes[j].y - nodes[i].y;
      const pull = 0.004 * Math.min(4, e.w);
      fx[i] += dx * pull;
      fy[i] += dy * pull;
      fx[j] -= dx * pull;
      fy[j] -= dy * pull;
    }
    nodes.forEach((n, i) => {
      fx[i] += (w / 2 - n.x) * 0.006;
      fy[i] += (h / 2 - n.y) * 0.006;
      n.x = Math.min(w - n.r - 8, Math.max(n.r + 8, n.x + fx[i] * 0.6));
      n.y = Math.min(h - n.r - 26, Math.max(n.r + 8, n.y + fy[i] * 0.6));
    });
  }
  return nodes;
}

const styles = StyleSheet.create({
  empty: { position: 'absolute', top: '45%', alignSelf: 'center', color: color.textMute, fontFamily: font.body },
});
