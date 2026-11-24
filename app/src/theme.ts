// Design tokens from DESIGN.md ("Lot Signage"). Change DESIGN.md first, then mirror it here.
import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';

export const colors = {
  asphalt: '#14161A',
  surface: '#1D2025',
  surfaceRaised: '#272B31',
  line: '#353A41',
  text: '#F3F2EE',
  textMuted: '#A4A8AF',
  textFaint: '#6C717A',
  primary: '#1F6FEB',
  onPrimary: '#FFFFFF',
  marking: '#FFC629',
  onMarking: '#14161A',
  free: '#2FD27A',
  freeFill: 'rgba(47,210,122,0.38)',
  low: '#FF8A3D',
  occupied: '#F2554C',
  occupiedFill: '#3A1C1C',
  overlayScrim: 'rgba(20,22,26,0.82)',
} as const;

/** Load with `useFonts(fontSources)`. Text falls back to the system font until they are ready. */
export const fontSources = {
  BarlowCondensed_600SemiBold,
  BarlowCondensed_800ExtraBold,
};

// Custom fonts carry their own weight, so styles using them do not set fontWeight.
export const fonts = {
  display: 'BarlowCondensed_800ExtraBold',
  label: 'BarlowCondensed_600SemiBold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const rounded = { none: 0, sm: 3, md: 6 } as const;

export const type = {
  display: { fontFamily: fonts.display, fontSize: 120, lineHeight: 120 },
  sign: { fontFamily: fonts.display, fontSize: 300, lineHeight: 300 },
  title: { fontFamily: fonts.label, fontSize: 22, letterSpacing: 0.9 },
  label: { fontFamily: fonts.label, fontSize: 14, letterSpacing: 1.7, textTransform: 'uppercase' as const },
  body: { fontSize: 14, lineHeight: 20 },
  data: { fontSize: 13, fontWeight: '600' as const, fontVariant: ['tabular-nums' as const] },
};
