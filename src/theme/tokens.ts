/**
 * Design tokens for Sternenklang.
 *
 * The visual language pairs a deep winter-night evergreen with warm paper,
 * champagne-gold foil and sparing berry-red seals. Display type is Fraunces,
 * lyrics are set in Lora, and interface copy uses DM Sans.
 */

export const colors = {
  // Winter night / evergreen surfaces
  night: '#071B17',
  pine: '#0B2A22',
  pineRaised: '#12352C',
  moss: '#1B4638',
  mossLight: '#2B5B49',

  // Paper surfaces
  cream: '#FAF4E6',
  paper: '#FFFCF4',
  paperWarm: '#F5ECD9',
  sand: '#EADDC3',
  line: '#E6D9BF',
  lineStrong: '#D5C39F',

  // Ink on paper
  ink: '#18342C',
  inkSoft: '#52665D',
  inkFaint: '#73827A',

  // Metallic accents
  gold: '#E7B75C',
  goldBright: '#F8D99B',
  goldSoft: '#C9A25C',
  goldText: '#8A5A16',
  goldLine: '#D9BE8C',

  // Festive red
  berry: '#B44132',
  berryDeep: '#9E3327',
  berrySoft: '#F2D7CF',

  // Muted copy on dark
  sage: '#A8C1B5',
  mist: '#D9E6DF',
  white: '#FFFFFF',
} as const;

export type ColorName = keyof typeof colors;

export const fonts = {
  display: 'Fraunces_700Bold',
  displaySemi: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_600SemiBold_Italic',
  lyric: 'Lora_400Regular',
  lyricItalic: 'Lora_400Regular_Italic',
  ui: 'DMSans_400Regular',
  uiMedium: 'DMSans_500Medium',
  uiSemiBold: 'DMSans_600SemiBold',
  uiBold: 'DMSans_700Bold',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 44,
  huge: 64,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const layout = {
  /** Maximum width of the reading column on the song screen. */
  readingWidth: 720,
  /** Maximum width of the home hero and songbook sheet. */
  homeWidth: 860,
  /** Minimum horizontal page gutter. */
  gutter: 22,
} as const;

/** Four comfortable reading sizes. Index 1 ("Mittel") is the default. */
export const lyricSizes = [
  { id: 'small', label: 'Klein', fontSize: 17, lineHeight: 29 },
  { id: 'medium', label: 'Mittel', fontSize: 19, lineHeight: 32 },
  { id: 'large', label: 'Groß', fontSize: 22, lineHeight: 37 },
  { id: 'xlarge', label: 'XL', fontSize: 25, lineHeight: 42 },
] as const;

export const DEFAULT_LYRIC_SIZE = 1;
export const LYRIC_SIZE_MIN = 0;
export const LYRIC_SIZE_MAX = lyricSizes.length - 1;

export const motion = {
  fast: 160,
  normal: 260,
  slow: 420,
} as const;

export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 } as const;

/**
 * Shadows tuned per platform. React Native Web understands boxShadow, while
 * native uses the classic shadow/elevation pair.
 */
export const shadows = {
  floating: {
    shadowColor: '#081712',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
  soft: {
    shadowColor: '#102A22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
} as const;
