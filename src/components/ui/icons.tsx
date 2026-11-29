import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { size?: number; color?: string; filled?: boolean };
// position:relative keeps icons above absolutely-positioned gradients on web
const base = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', style: { position: 'relative' as const } });
const stroke = (c: string) => ({ stroke: c, strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });

/** Hand-drawn line icon set: one stroke weight, rounded ends, so every screen feels the same. */
export const Icon = {
  Home: ({ size = 24, color = '#fff', filled }: P) => (
    <Svg {...base(size)}><Path d="M3.5 10.5 12 3.5l8.5 7V20a1 1 0 0 1-1 1H15v-6H9v6H4.5a1 1 0 0 1-1-1z" {...stroke(color)} fill={filled ? color : 'none'} /></Svg>
  ),
  Search: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Circle cx="11" cy="11" r="6.5" {...stroke(color)} /><Path d="m20 20-4.2-4.2" {...stroke(color)} /></Svg>
  ),
  Plus: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M12 5v14M5 12h14" {...stroke(color)} strokeWidth={2.4} /></Svg>
  ),
  Rooms: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" {...stroke(color)} /></Svg>
  ),
  User: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Circle cx="12" cy="8" r="4" {...stroke(color)} /><Path d="M4.5 20.5c1-3.8 3.9-6 7.5-6s6.5 2.2 7.5 6" {...stroke(color)} /></Svg>
  ),
  Bell: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0" {...stroke(color)} /></Svg>
  ),
  Message: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M4 5.5h16v11H9.5L5 20v-3.5H4z" {...stroke(color)} /></Svg>
  ),
  Play: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M8 5.5v13l11-6.5z" fill={color} /></Svg>
  ),
  Pause: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Rect x="6.5" y="5" width="4" height="14" rx="1.2" fill={color} /><Rect x="13.5" y="5" width="4" height="14" rx="1.2" fill={color} /></Svg>
  ),
  Close: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M6 6l12 12M18 6 6 18" {...stroke(color)} /></Svg>
  ),
  Flame: ({ size = 24, color = '#fff', filled }: P) => (
    <Svg {...base(size)}><Path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.6 3-5.6 3.6-9.3 2.4 1.5 3.6 3.6 3.6 5.6 1-.6 1.6-1.8 1.7-3.2 2.3 1.9 4.1 4.3 4.1 7C18.5 18.3 16 21 12 21z" {...stroke(color)} fill={filled ? color : 'none'} /></Svg>
  ),
  Comment: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M12 20a8 8 0 1 0-7-4.1L4 20l4.2-1A8 8 0 0 0 12 20z" {...stroke(color)} /></Svg>
  ),
  Headphones: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M4 15v-3a8 8 0 0 1 16 0v3" {...stroke(color)} /><Rect x="3.5" y="14" width="4" height="6.5" rx="1.6" {...stroke(color)} /><Rect x="16.5" y="14" width="4" height="6.5" rx="1.6" {...stroke(color)} /></Svg>
  ),
  Share: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M14 5l6 6-6 6M20 11h-9a6 6 0 0 0-6 6v1.5" {...stroke(color)} /></Svg>
  ),
  More: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Circle cx="5.5" cy="12" r="1.6" fill={color} /><Circle cx="12" cy="12" r="1.6" fill={color} /><Circle cx="18.5" cy="12" r="1.6" fill={color} /></Svg>
  ),
  Pin: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" {...stroke(color)} /><Circle cx="12" cy="10" r="2.3" {...stroke(color)} /></Svg>
  ),
  Heart: ({ size = 24, color = '#fff', filled }: P) => (
    <Svg {...base(size)}><Path d="M12 20s-7.5-4.6-9-9.6A4.8 4.8 0 0 1 12 7.3a4.8 4.8 0 0 1 9 3.1c-1.5 5-9 9.6-9 9.6z" {...stroke(color)} fill={filled ? color : 'none'} /></Svg>
  ),
  Mic: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Rect x="9" y="3" width="6" height="11.5" rx="3" {...stroke(color)} /><Path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" {...stroke(color)} /></Svg>
  ),
  Camera: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M4 8h3.5l1.8-2.5h5.4L16.5 8H20v11H4z" {...stroke(color)} /><Circle cx="12" cy="13.3" r="3.3" {...stroke(color)} /></Svg>
  ),
  Video: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Rect x="3" y="6" width="13" height="12" rx="2.5" {...stroke(color)} /><Path d="m16 10.5 5-3v9l-5-3" {...stroke(color)} /></Svg>
  ),
  Text: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M5 6.5h14M12 6.5V19M8.5 19h7" {...stroke(color)} /></Svg>
  ),
  Live: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Circle cx="12" cy="12" r="2.3" fill={color} /><Path d="M8 8a5.7 5.7 0 0 0 0 8M16 8a5.7 5.7 0 0 1 0 8M5.2 5.2a9.6 9.6 0 0 0 0 13.6M18.8 5.2a9.6 9.6 0 0 1 0 13.6" {...stroke(color)} /></Svg>
  ),
  Poll: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M6 20V13M12 20V5M18 20v-9" {...stroke(color)} strokeWidth={2.4} /></Svg>
  ),
  Hourglass: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 8 5 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 5-8 8.5s8 3.5 8 8.5" {...stroke(color)} /></Svg>
  ),
  Sparkle: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="M12 3.5c.6 4.4 2.6 6.4 7 7-4.4.6-6.4 2.6-7 7-.6-4.4-2.6-6.4-7-7 4.4-.6 6.4-2.6 7-7z" {...stroke(color)} /></Svg>
  ),
  Radio: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Rect x="3" y="8" width="18" height="12" rx="3" {...stroke(color)} /><Circle cx="15.5" cy="14" r="2.6" {...stroke(color)} /><Path d="M6.5 12.5h4M6.5 15.5h4M7 8l10-4.5" {...stroke(color)} /></Svg>
  ),
  Check: ({ size = 24, color = '#fff' }: P) => (
    <Svg {...base(size)}><Path d="m5 12.5 4.5 4.5L19 7.5" {...stroke(color)} strokeWidth={2.4} /></Svg>
  ),
  Verified: ({ size = 16, color = '#8B5CF6' }: P) => (
    <Svg {...base(size)}><Path d="M12 2.5l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21.5l-2.4-1.8-3 .2-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z" fill={color} /><Path d="m8.5 12 2.3 2.3 4.7-4.7" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
  ),
};
