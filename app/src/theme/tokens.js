import { Platform } from 'react-native';

/**
 * BODYVERSE editorial palette, typography, and spacing tokens
 * extracted directly from frontend/src/styles/tokens.css & index.css.
 */

export const COLORS = {
  // Core Editorial Palette
  ivory: '#F5F3ED',
  stone: '#E7E5DF',
  stoneDeep: '#DDDAD2',
  stonePanel: 'rgba(231, 229, 223, 0.50)',
  stoneHeader: 'rgba(231, 229, 223, 0.35)',
  stoneBanner: 'rgba(231, 229, 223, 0.65)',
  ivoryOverlay: 'rgba(245, 243, 237, 0.95)',
  stoneOverlay: 'rgba(231, 229, 223, 0.75)',

  ink: '#202420',
  inkBody: 'rgba(32, 36, 32, 0.85)',
  inkMuted: '#595E59',
  inkFaint: '#7E827D',

  // Scientific Accents
  forest: '#48634D',
  forestSoft: 'rgba(72, 99, 77, 0.25)',
  forestBorder: 'rgba(72, 99, 77, 0.50)',
  ochre: '#8A6D3B',
  gold: '#B3832D',
  goldText: '#9A6E1F',
  goldSoft: 'rgba(179, 131, 45, 0.15)',
  rust: '#B84F38',
  rustSoft: 'rgba(184, 79, 56, 0.08)',
  rustBorder: 'rgba(184, 79, 56, 0.50)',

  // Structural Rules
  rule: 'rgba(32, 36, 32, 0.15)',
  ruleMid: 'rgba(32, 36, 32, 0.20)',
  ruleSubtle: 'rgba(32, 36, 32, 0.10)',
  ruleDivider: 'rgba(32, 36, 32, 0.12)',
  ruleStrong: 'rgba(32, 36, 32, 0.28)',
  ruleHover: 'rgba(32, 36, 32, 0.45)',
  gridLine: 'rgba(32, 36, 32, 0.045)',
  disabledBg: 'rgba(32, 36, 32, 0.30)',
};

export const FONTS = {
  sansRegular: 'Manrope_400Regular',
  sansMedium: 'Manrope_500Medium',
  sansSemiBold: 'Manrope_600SemiBold',
  sansBold: 'Manrope_700Bold',
  serifRegular: 'Newsreader_400Regular',
  serifMedium: 'Newsreader_500Medium',
  serifSemiBold: 'Newsreader_600SemiBold',
  serifItalic: 'Newsreader_400Regular_Italic',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }),
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const RADII = {
  none: 0,
  sharp: 1,
};

export const TYPE = {
  eyebrow: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 10,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    color: COLORS.inkMuted,
  },
  monoTag: {
    fontFamily: FONTS.mono,
    fontSize: 10,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: COLORS.inkFaint,
  },
  panelTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 20,
    color: COLORS.ink,
  },
  sectionTitle: {
    fontFamily: FONTS.serifRegular,
    fontSize: 22,
    lineHeight: 28,
    color: COLORS.ink,
  },
  body: {
    fontFamily: FONTS.sansRegular,
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.inkBody,
  },
  caption: {
    fontFamily: FONTS.sansRegular,
    fontSize: 11,
    lineHeight: 15,
    color: COLORS.inkMuted,
  },
};
