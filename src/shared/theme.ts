export const colors = {
  brandPrimary: '#174E3B',
  brandDark: '#123C2D',
  brandAccent: '#8CC77E',
  brandSoftBg: '#E6F2EB',
  brandSoftBorder: '#B8D8C5',
  surfaceCanvas: '#F6F8F5',
  surfaceCard: '#FFFFFF',
  surfaceMuted: '#F0F4F1',
  borderDefault: '#DDE4DF',
  borderInput: '#D2DBD5',
  textPrimary: '#16231C',
  textSecondary: '#5A6B62',
  textMuted: '#83938B',
  textOnBrand: '#FFFFFF',
  dangerPrimary: '#A82429',
  dangerText: '#B3262B',
  dangerSoftBg: '#FDF0F0',
  dangerSoftBorder: '#F2C9CB',
  overlayBackdrop: 'rgba(18, 60, 45, 0.35)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const typography = {
  heroTitle: 28,
  screenTitle: 24,
  sectionTitle: 18,
  cardTitle: 16,
  body: 15,
  label: 14,
  caption: 13,
  micro: 12,
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  typography,
} as const;

export type AppTheme = typeof theme;
