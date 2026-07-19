// ─────────────────────────────────────────────────────────────────────────────
// DESIGN SYSTEM — COLOR TOKENS
// ─────────────────────────────────────────────────────────────────────────────

export const Palette = {
  // Brand
  primary: '#E23744',
  primaryLight: '#ED5A6B',
  primaryDark: '#B82933',
  primarySurface: '#FCEAEB',

  // Secondary
  secondary: '#1C1C1E',
  secondaryLight: '#2C2C2E',

  // Accent
  accent: '#FF2D55',
  accentGreen: '#30D158',
  accentBlue: '#0A84FF',
  accentPurple: '#BF5AF2',
  accentYellow: '#FFD60A',

  // Neutrals
  white: '#FFFFFF',
  black: '#000000',

  // Grays
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Semantic
  success: '#30D158',
  successLight: '#D1F5DC',
  warning: '#FFD60A',
  warningLight: '#FFF8D6',
  error: '#FF3B30',
  errorLight: '#FFE5E3',
  info: '#0A84FF',
  infoLight: '#E5F1FF',

  // Veg / Non-Veg
  veg: '#00A877',
  nonVeg: '#E43B3B',

  // Overlay
  overlay: 'rgba(0,0,0,0.5)',
  overlayLight: 'rgba(0,0,0,0.2)',
  glass: 'rgba(255,255,255,0.12)',
  glassDark: 'rgba(0,0,0,0.4)',
};

export const LightTheme = {
  // Backgrounds
  background: '#FFFFFF',
  backgroundSecondary: '#F9FAFB',
  backgroundTertiary: '#F3F4F6',
  surface: '#FFFFFF',
  surfaceSecondary: '#F9FAFB',
  card: '#FFFFFF',
  cardBorder: '#F3F4F6',

  // Text
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textTertiary: '#9CA3AF',
  textInverse: '#FFFFFF',
  textBrand: '#FF5A00',

  // UI Elements
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  divider: '#F3F4F6',
  placeholder: '#9CA3AF',

  // Status Bar
  statusBar: 'dark',

  // Shadows
  shadowColor: '#000000',
  shadowOpacity: 0.08,

  // Brand
  primary: Palette.primary,
  primaryLight: Palette.primaryLight,
  primarySurface: Palette.primarySurface,
};

export const DarkTheme = {
  // Backgrounds
  background: '#000000',
  backgroundSecondary: '#0D0D0D',
  backgroundTertiary: '#1A1A1A',
  surface: '#1C1C1E',
  surfaceSecondary: '#2C2C2E',
  card: '#1C1C1E',
  cardBorder: '#2C2C2E',

  // Text
  textPrimary: '#F9FAFB',
  textSecondary: '#9CA3AF',
  textTertiary: '#6B7280',
  textInverse: '#111827',
  textBrand: '#FF7A30',

  // UI Elements
  border: '#2C2C2E',
  borderLight: '#3A3A3C',
  divider: '#2C2C2E',
  placeholder: '#6B7280',

  // Status Bar
  statusBar: 'light',

  // Shadows
  shadowColor: '#000000',
  shadowOpacity: 0.3,

  // Brand
  primary: Palette.primaryLight,
  primaryLight: Palette.primary,
  primarySurface: 'rgba(255, 90, 0, 0.15)',
};

export type Theme = typeof LightTheme;
