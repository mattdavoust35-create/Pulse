/**
 * Pulse design tokens. Every colour, gradient, radius and type style in the app
 * comes from here, so the whole look can be tuned in one place.
 */
export const APP_NAME = 'Pulse';

export const color = {
  bg: '#07080F', // deep black, slightly blue
  bgRaised: '#0D0F1A',
  glass: 'rgba(255,255,255,0.055)',
  glassStrong: 'rgba(255,255,255,0.09)',
  glassBorder: 'rgba(255,255,255,0.10)',
  text: '#F5F3FA',
  textSoft: '#B4B0C7',
  textMute: '#7A7690',
  orange: '#FF7A1A',
  amber: '#FFB23F',
  pink: '#FF3D8B',
  violet: '#8B5CF6',
  live: '#FF3B5C',
  success: '#3DDC97',
} as const;

export const gradient = {
  // the signature: amber → orange → pink → violet
  pulse: ['#FFB23F', '#FF6A2B', '#FF3D8B', '#8B5CF6'] as const,
  warm: ['#FFB23F', '#FF5E3A'] as const,
  cool: ['#FF3D8B', '#8B5CF6'] as const,
  chip: ['rgba(255,106,43,0.30)', 'rgba(139,92,246,0.30)'] as const,
};

export const radius = { xs: 8, sm: 12, md: 18, lg: 24, xl: 32, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const font = {
  display: 'Sora_700Bold',
  displaySemi: 'Sora_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
} as const;

export const type = {
  title: { fontFamily: font.display, fontSize: 28, letterSpacing: -0.6, color: color.text },
  h2: { fontFamily: font.display, fontSize: 19, letterSpacing: -0.3, color: color.text },
  name: { fontFamily: font.bodySemi, fontSize: 15, color: color.text },
  body: { fontFamily: font.body, fontSize: 15, lineHeight: 21, color: color.text },
  small: { fontFamily: font.bodyMedium, fontSize: 13, color: color.textSoft },
  tiny: { fontFamily: font.bodyMedium, fontSize: 11, color: color.textMute },
} as const;

/** Space reserved at the bottom of scroll views for the floating bar + mini player. */
export const TAB_BAR_SPACE = 150;
