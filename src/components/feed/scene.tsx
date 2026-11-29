import { memo } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import type { SceneKey } from '@/data/types';

/**
 * Illustrated stand-ins for photos in the sample data (no stock photos are bundled).
 * Real posts will show the user's own image here.
 */
export const Scene = memo(function Scene({ k }: { k: SceneKey }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2A1748" />
          <Stop offset="0.55" stopColor="#E0533A" />
          <Stop offset="1" stopColor="#FFB23F" />
        </LinearGradient>
        <LinearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FF8A3D" />
          <Stop offset="1" stopColor="#3B1C5A" />
        </LinearGradient>
        <LinearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1B2350" />
          <Stop offset="0.7" stopColor="#C2417A" />
          <Stop offset="1" stopColor="#FF9A4A" />
        </LinearGradient>
        <LinearGradient id="track" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#1A1033" />
          <Stop offset="1" stopColor="#3A1D6E" />
        </LinearGradient>
        <LinearGradient id="warmroom" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3A2214" />
          <Stop offset="1" stopColor="#120B10" />
        </LinearGradient>
        <LinearGradient id="sun" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE3A3" />
          <Stop offset="1" stopColor="#FFB23F" />
        </LinearGradient>
      </Defs>
      {k === 'chantier' && (
        <G>
          <Rect width="400" height="300" fill="url(#dusk)" />
          <Circle cx="300" cy="190" r="38" fill="url(#sun)" opacity={0.95} />
          {[30, 70, 110, 150].map((x, i) => (
            <Rect key={i} x={x} y={120 - i * 8} width="26" height={110 + i * 8} fill="#1C0F22" opacity={0.85} />
          ))}
          <Path d="M20 110h170M40 110v-20h120v20" stroke="#1C0F22" strokeWidth={4} />
          <Rect y="230" width="400" height="70" fill="#1A0D16" />
          <G>
            <Rect x="190" y="196" width="110" height="34" rx="6" fill="#E88A1A" />
            <Rect x="230" y="168" width="52" height="34" rx="4" fill="#F2A23A" />
            <Rect x="236" y="174" width="22" height="18" fill="#2A1748" opacity={0.8} />
            <Path d="M232 190 172 132 132 176" stroke="#E88A1A" strokeWidth={12} strokeLinecap="round" fill="none" />
            <Path d="M124 170l22 4-8 22-20-6z" fill="#C46E12" />
            <Rect x="182" y="228" width="128" height="16" rx="8" fill="#22141A" />
            {[194, 218, 242, 266, 290].map((x) => (
              <Circle key={x} cx={x} cy="236" r="5" fill="#3A2A30" />
            ))}
          </G>
        </G>
      )}
      {k === 'lac' && (
        <G>
          <Rect width="400" height="300" fill="url(#lake)" />
          <Circle cx="200" cy="150" r="46" fill="url(#sun)" />
          <Path d="M0 150 70 120 140 140 230 112 320 136 400 118V160H0z" fill="#3A1A40" />
          <Rect y="155" width="400" height="145" fill="#2A1238" opacity={0.92} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Rect key={i} x={160 - i * 10} y={168 + i * 18} width={80 + i * 20} height="3" rx="1.5" fill="#FFB23F" opacity={0.7 - i * 0.1} />
          ))}
          <Path d="M300 300c4-60 10-90 28-130" stroke="#120814" strokeWidth={5} fill="none" />
          <Path d="M328 170 230 130" stroke="#120814" strokeWidth={2} />
          <Path d="M230 130v60" stroke="#FFE3A3" strokeWidth={1} opacity={0.6} />
          <Path d="M290 300c0-30 8-46 20-52 14 6 18 26 18 52z" fill="#120814" />
          <Circle cx="309" cy="236" r="10" fill="#120814" />
        </G>
      )}
      {k === 'run' && (
        <G>
          <Rect width="400" height="300" fill="url(#dawn)" />
          {[[0, 140, 50], [50, 90, 40], [92, 170, 60], [156, 110, 44], [204, 150, 70], [278, 80, 50], [330, 130, 70]].map(([x, h, w], i) => (
            <Rect key={i} x={x} y={300 - h - 60} width={w} height={h + 60} fill="#16112E" />
          ))}
          <Rect y="250" width="400" height="50" fill="#0E0A1E" />
          <G transform="translate(196 150)">
            <Circle cx="12" cy="0" r="11" fill="#0E0A1E" />
            <Path d="M10 12 2 52M6 30l24-8M6 30l-22 10M2 52l26 30M2 52l-18 34" stroke="#0E0A1E" strokeWidth={9} strokeLinecap="round" fill="none" />
          </G>
        </G>
      )}
      {k === 'moto' && (
        <G>
          <Rect width="400" height="300" fill="url(#track)" />
          <Path d="M-20 300C80 200 220 160 420 170V300z" fill="#241645" />
          <Path d="M-20 300C80 200 220 160 420 170" stroke="#FF3D8B" strokeWidth={6} strokeDasharray="18 14" fill="none" />
          <G transform="rotate(-18 210 190)">
            <Circle cx="160" cy="210" r="26" fill="none" stroke="#0B0716" strokeWidth={10} />
            <Circle cx="270" cy="210" r="26" fill="none" stroke="#0B0716" strokeWidth={10} />
            <Path d="M160 210l40-46h56l14 46M200 164l-10-20h40" stroke="#5B8CFF" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <Path d="M206 150c14-20 40-24 58-12l-6 22h-44z" fill="#8B5CF6" />
            <Circle cx="236" cy="128" r="16" fill="#FF7A1A" />
          </G>
          {[0, 1, 2, 3].map((i) => (
            <Rect key={i} x={20 + i * 18} y={150 + i * 16} width={60 - i * 8} height="3" rx="1.5" fill="#fff" opacity={0.25} />
          ))}
        </G>
      )}
      {k === 'atelier' && (
        <G>
          <Rect width="400" height="300" fill="#140F24" />
          <Path d="M0 300 120 120h160L400 300z" fill="#1F1838" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Rect key={i} x={150 + (i % 2) * 6} y={140 + i * 30} width={100 - (i % 2) * 12} height="4" rx="2" fill="#FFB23F" opacity={0.4} />
          ))}
          <Circle cx="200" cy="96" r="40" fill="#FF7A1A" opacity={0.2} />
          <Circle cx="200" cy="96" r="20" fill="#FFB23F" opacity={0.6} />
          <Path d="M60 300V180h40v120M300 300V170h50v130" fill="#0B0716" />
        </G>
      )}
      {k === 'cuisine' && (
        <G>
          <Rect width="400" height="300" fill="url(#warmroom)" />
          <Circle cx="200" cy="180" r="100" fill="#2A1A1A" />
          <Circle cx="200" cy="180" r="80" fill="#F2E6D8" />
          <Circle cx="200" cy="180" r="56" fill="#E8A13A" />
          <Circle cx="186" cy="168" r="10" fill="#C2312F" />
          <Circle cx="216" cy="190" r="10" fill="#C2312F" />
          <Circle cx="208" cy="160" r="6" fill="#3E8E4E" />
        </G>
      )}
    </Svg>
  );
});
