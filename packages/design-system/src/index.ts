/**
 * Design Tokens for Interactive 3D Personal Experience Platform
 * Direction: Premium warm ivory museum aesthetic, restrained shadows, elegant typography
 */

export const colors = {
  // Architectural Ivory & Warm Neutrals
  ivory: {
    50: '#FDFBF7',
    100: '#FAF8F5',
    200: '#F4EFE6',
    300: '#EAE2D5',
    400: '#D5C7B5',
    500: '#B8A38D',
    600: '#8E7761',
    700: '#675442',
    800: '#46372A',
    900: '#2C2219',
  },

  // Charcoal & Editorial Text
  charcoal: {
    50: '#F6F6F6',
    100: '#E7E7E7',
    200: '#D1D1D1',
    300: '#B0B0B0',
    400: '#888888',
    500: '#6D6D6D',
    600: '#5D5D5D',
    700: '#4F4F4F',
    800: '#333333',
    900: '#1A1816',
    950: '#0F0E0D',
  },

  // Architectural Accents (Warm Bronze, Gallery Brass, Deep Forest)
  accent: {
    bronze: '#8C6239',
    brass: '#C8A97E',
    forest: '#263D33',
    crimson: '#8C2D2D',
  },

  // Semantic UI Status
  status: {
    success: '#2E7D32',
    warning: '#ED6C02',
    error: '#D32F2F',
    info: '#0288D1',
  },

  // Terracotta & Warm Gallery Clay
  terracotta: {
    50: '#FDF6F3',
    100: '#FBECE6',
    200: '#F7D9CE',
    300: '#EEBAA7',
    400: '#E29479',
    500: '#D57352',
    600: '#C25735',
    700: '#A24326',
    800: '#833822',
    900: '#6C3120',
  },
} as const;

export const typography = {
  fontFamily: {
    sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
    serif: ['"Playfair Display"', '"Newsreader"', 'Georgia', 'serif'],
    mono: ['"JetBrains Mono"', 'monospace'],
  },
  fontSize: {
    xs: ['0.75rem', { lineHeight: '1rem' }],
    sm: ['0.875rem', { lineHeight: '1.25rem' }],
    base: ['1rem', { lineHeight: '1.5rem' }],
    lg: ['1.125rem', { lineHeight: '1.75rem' }],
    xl: ['1.25rem', { lineHeight: '1.75rem' }],
    '2xl': ['1.5rem', { lineHeight: '2rem' }],
    '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
    '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
    '5xl': ['3rem', { lineHeight: '1.16' }],
  },
  fontWeight: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;

export const shadows = {
  none: 'none',
  soft: '0 2px 8px -1px rgba(44, 34, 25, 0.06), 0 1px 4px -1px rgba(44, 34, 25, 0.04)',
  medium: '0 8px 24px -4px rgba(44, 34, 25, 0.08), 0 4px 8px -2px rgba(44, 34, 25, 0.04)',
  elevated: '0 20px 40px -8px rgba(44, 34, 25, 0.12), 0 8px 16px -4px rgba(44, 34, 25, 0.06)',
  frame: 'inset 0 0 0 1px rgba(44, 34, 25, 0.1), 0 4px 12px rgba(44, 34, 25, 0.08)',
} as const;

export const spacing = {
  0: '0px',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
} as const;

export const radii = {
  none: '0px',
  sm: '0.25rem',
  md: '0.5rem',
  lg: '0.75rem',
  xl: '1rem',
  full: '9999px',
} as const;

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  normal: '250ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '350ms cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

export const tailwindPreset = {
  theme: {
    extend: {
      colors,
      fontFamily: typography.fontFamily,
      boxShadow: shadows,
      borderRadius: radii,
    },
  },
};
