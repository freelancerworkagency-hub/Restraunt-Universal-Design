export type ThemePresetId = 'obsidian' | 'forest' | 'cobalt' | 'garnet' | 'espresso';

export interface ThemePreset {
  id: ThemePresetId;
  label: string;
  accent: string;
  hover: string;
  soft: string;
  border: string;
  ink: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'obsidian',
    label: 'Obsidian',
    accent: '#111111',
    hover: '#2B2B29',
    soft: '#F2F2EF',
    border: '#D4D4D0',
    ink: '#111111',
  },
  {
    id: 'forest',
    label: 'Forest',
    accent: '#1D4433',
    hover: '#163527',
    soft: '#EFF4F1',
    border: '#C9DBD1',
    ink: '#163527',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    accent: '#1E3A78',
    hover: '#172E60',
    soft: '#EFF3F9',
    border: '#C7D3EA',
    ink: '#172E60',
  },
  {
    id: 'garnet',
    label: 'Garnet',
    accent: '#6E1E2A',
    hover: '#571620',
    soft: '#F8EFF0',
    border: '#E5CACE',
    ink: '#571620',
  },
  {
    id: 'espresso',
    label: 'Espresso',
    accent: '#4A3A31',
    hover: '#382B24',
    soft: '#F5F1EE',
    border: '#DDD3CC',
    ink: '#382B24',
  },
];

export interface BrandConfig {
  /** Empty string renders the pure geometric emblem with zero name tag */
  name: string;
  tagline: string;
  city: string;
  address: string;
  phone: string;
  phoneHref: string;
  membershipName: string;
  themeId: ThemePresetId;
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  name: '',
  tagline: 'Modern dining, online ordering, live delivery tracking & table reservations.',
  city: 'City Center',
  address: '120 Main Street, City Center',
  phone: '+1 (000) 000-0000',
  phoneHref: 'tel:+10000000000',
  membershipName: 'Member Pass',
  themeId: 'obsidian',
};

export const BRAND_STORAGE_KEY = 'universal_restro_brand_v1';

export function loadBrandConfig(): BrandConfig {
  try {
    const raw = localStorage.getItem(BRAND_STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BrandConfig>;
    return {
      ...DEFAULT_BRAND_CONFIG,
      ...parsed,
      themeId: THEME_PRESETS.some((p) => p.id === parsed.themeId)
        ? (parsed.themeId as ThemePresetId)
        : 'obsidian',
    };
  } catch {
    return DEFAULT_BRAND_CONFIG;
  }
}

export function saveBrandConfig(config: BrandConfig): void {
  try {
    localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

export function applyThemePreset(themeId: ThemePresetId): void {
  const preset = THEME_PRESETS.find((p) => p.id === themeId) ?? THEME_PRESETS[0];
  const root = document.documentElement;
  root.style.setProperty('--accent', preset.accent);
  root.style.setProperty('--accent-hover', preset.hover);
  root.style.setProperty('--accent-soft', preset.soft);
  root.style.setProperty('--accent-border', preset.border);
  root.style.setProperty('--accent-ink', preset.ink);
}

export function getDisplayBrandName(config: BrandConfig): string {
  return config.name.trim() || 'Your Restaurant';
}
