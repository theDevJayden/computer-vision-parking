// Design tokens from DESIGN.md ("Bento Light"). Change DESIGN.md first, then mirror it here.
import type { ViewStyle } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';

export const colors = {
  canvas: '#F2F4F7',
  surface: '#FFFFFF',
  surfaceMuted: '#F2F4F7',
  line: '#E4E7EC',
  text: '#101828',
  textMuted: '#475467',
  textFaint: '#98A2B3',
  primary: '#1F6FEB',
  primarySoft: '#E8F0FE',
  onPrimary: '#FFFFFF',
  accent: '#D4F25A',
  onAccent: '#101828',
  free: '#067647',
  freeSoft: '#E3F8EE',
  freeFill: 'rgba(23,178,106,0.36)',
  low: '#B54708',
  lowSoft: '#FEF0DC',
  occupied: '#D92D20',
  occupiedSoft: '#FDECEA',
  freeBright: '#17B26A',
  lowBright: '#F79009',
  occupiedBright: '#F04438',
  media: '#0C111D',
  onMedia: '#FFFFFF',
  onMediaMuted: '#CDD5DF',
  glass: 'rgba(12,17,29,0.42)',
  glassLine: 'rgba(255,255,255,0.28)',
  glassSelected: '#FFFFFF',
} as const;

/** Load with `useFonts(fontSources)`. Text falls back to the system font until they are ready. */
export const fontSources = {
  ...Feather.font,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
};

// Custom fonts carry their own weight, so styles using them do not set fontWeight.
export const fonts = {
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const rounded = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

const tnum = ['tabular-nums' as const];

export const type = {
  display: { fontFamily: fonts.extrabold, fontSize: 64, lineHeight: 68, letterSpacing: -1.9, fontVariant: tnum },
  sign: { fontFamily: fonts.extrabold, fontSize: 280, lineHeight: 290, letterSpacing: -11, fontVariant: tnum },
  title: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  body: { fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
  data: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18, fontVariant: tnum },
  stat: { fontFamily: fonts.extrabold, fontSize: 26, lineHeight: 30, fontVariant: tnum },
};

/** Soft card shadow (DESIGN.md elevation.card). `boxShadow` works on iOS, Android (new architecture) and web. */
export const cardShadow: ViewStyle = { boxShadow: '0 1px 2px rgba(16,24,40,0.05), 0 4px 14px rgba(16,24,40,0.06)' };

/** Shadow for floating things: toast, glass controls (DESIGN.md elevation.float). */
export const floatShadow: ViewStyle = { boxShadow: '0 8px 24px rgba(16,24,40,0.18)' };

/** Hard offset shadow under funky buttons (DESIGN.md: Buttons). `ink` is the outline colour. */
export function hardShadow(ink: string, depth: number): ViewStyle {
  return { boxShadow: `0px ${depth}px 0px ${ink}` };
}
