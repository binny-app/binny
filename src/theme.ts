import { useColorScheme } from 'react-native';

export interface Theme {
  dark: boolean;
  /** Screen background. */
  bg: string;
  /** Rounded rows, floating buttons, selected day. */
  surface: string;
  /** Pills inside a surface row. */
  pill: string;
  text: string;
  /** Weekday, labels. */
  textSecondary: string;
  /** Times, hints, unselected days. */
  textTertiary: string;
  separator: string;
  /** Pill outline (unselected). */
  outline: string;
  /** Big bottom button. */
  buttonBg: string;
  buttonText: string;
  /** Binny's accent: the dot by the date, today's weekday, bin-day marks. */
  accent: string;
  accentSoft: string;
  danger: string;
  /** Blue text links. */
  link: string;
  /** Bin colours: garbage yellow (Joi's sun), recycling blue (blue bins). Green is kept for organics. */
  garbage: string;
  recycling: string;
}

const ACCENT = '#2FB36B';

const dark: Theme = {
  dark: true,
  bg: '#121212',
  surface: '#1F1F1F',
  pill: '#2C2C2E',
  text: '#FFFFFF',
  textSecondary: '#8E8E93',
  textTertiary: '#545458',
  separator: '#232325',
  outline: '#3A3A3C',
  buttonBg: '#D6D6D6',
  buttonText: '#111111',
  accent: ACCENT,
  accentSoft: 'rgba(47,179,107,0.18)',
  danger: '#FF6B5E',
  link: '#0A84FF',
  garbage: '#F0C90A',
  recycling: '#3B9CFF',
};

const light: Theme = {
  dark: false,
  bg: '#FFFFFF',
  surface: '#F3F3F5',
  pill: '#E8E8EB',
  text: '#0D0D0D',
  textSecondary: '#8E8E93',
  textTertiary: '#C2C2C7',
  separator: '#EFEFF1',
  outline: '#DCDCE0',
  buttonBg: '#111111',
  buttonText: '#FFFFFF',
  accent: ACCENT,
  accentSoft: 'rgba(47,179,107,0.14)',
  danger: '#D93B2B',
  link: '#007AFF',
  garbage: '#D4A600',
  recycling: '#1A6FE0',
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
