import { ThemeConfig } from './types';

export const DEFAULT_THEME: ThemeConfig = {
  preset: 'default',
  primaryColor: '#0F2342',
  accentColor: '#C9A227',
  secondaryColor: '#6E1423',
  bgColor: '#FAF7F0',
  textColor: '#0F2342',
  ethiopicFont: 'noto-sans',
  headingWeight: 'extrabold',
  fontSizeScale: 'md',
};

export const THEME_PRESETS: Record<
  Exclude<ThemeConfig['preset'], 'custom'>,
  { label: string; colors: Pick<ThemeConfig, 'primaryColor' | 'accentColor' | 'secondaryColor' | 'bgColor' | 'textColor'> }
> = {
  default: {
    label: 'ነባሪ (Royal Navy & Gold)',
    colors: {
      primaryColor: '#0F2342',
      accentColor: '#C9A227',
      secondaryColor: '#6E1423',
      bgColor: '#FAF7F0',
      textColor: '#0F2342',
    },
  },
  emerald: {
    label: 'አረንጓዴ እና ወርቅ (Emerald & Gold)',
    colors: {
      primaryColor: '#0B3B2E',
      accentColor: '#D4AF37',
      secondaryColor: '#8A5A00',
      bgColor: '#F5FAF7',
      textColor: '#0B3B2E',
    },
  },
  crimson: {
    label: 'ቀይ እና ወርቅ (Crimson & Ivory)',
    colors: {
      primaryColor: '#5C101E',
      accentColor: '#D4AF37',
      secondaryColor: '#1E293B',
      bgColor: '#FDF8F6',
      textColor: '#2D0A12',
    },
  },
  midnight: {
    label: 'ጥቁር ሰማያዊ (Midnight & Gold)',
    colors: {
      primaryColor: '#111827',
      accentColor: '#E5C65C',
      secondaryColor: '#374151',
      bgColor: '#F8FAFC',
      textColor: '#111827',
    },
  },
};

export function normalizeThemeConfig(raw: unknown): ThemeConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_THEME;
  const r = raw as Partial<ThemeConfig>;
  return {
    preset: r.preset && ['default', 'emerald', 'crimson', 'midnight', 'custom'].includes(r.preset) ? r.preset : 'default',
    primaryColor: typeof r.primaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.primaryColor) ? r.primaryColor : DEFAULT_THEME.primaryColor,
    accentColor: typeof r.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.accentColor) ? r.accentColor : DEFAULT_THEME.accentColor,
    secondaryColor: typeof r.secondaryColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.secondaryColor) ? r.secondaryColor : DEFAULT_THEME.secondaryColor,
    bgColor: typeof r.bgColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.bgColor) ? r.bgColor : DEFAULT_THEME.bgColor,
    textColor: typeof r.textColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(r.textColor) ? r.textColor : DEFAULT_THEME.textColor,
    ethiopicFont: r.ethiopicFont && ['noto-sans', 'abyssinica', 'noto-serif'].includes(r.ethiopicFont) ? r.ethiopicFont : 'noto-sans',
    headingWeight: r.headingWeight && ['normal', 'semibold', 'bold', 'extrabold'].includes(r.headingWeight) ? r.headingWeight : 'extrabold',
    fontSizeScale: r.fontSizeScale && ['sm', 'md', 'lg'].includes(r.fontSizeScale) ? r.fontSizeScale : 'md',
  };
}

export function hexToRgbChannels(hex: string, fallback = '15 35 66'): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
}
