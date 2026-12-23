export type AccentThemeId =
  | 'brass'
  | 'cobalt'
  | 'emerald'
  | 'rose'
  | 'indigo'
  | 'ink';

export interface AccentThemePreset {
  id: AccentThemeId;
  label: string;
  primary: string;
  hover: string;
  light: string;
  glow: string;
  glowStrong: string;
  soft: string;
  border: string;
  veil: string;
}

export const ACCENT_THEME_STORAGE_KEY = 'prashnapatra_accent_theme_v2';

export const ACCENT_THEMES: AccentThemePreset[] = [
  {
    id: 'brass',
    label: 'Warm Brass',
    primary: '#B8893A',
    hover: '#D2A65A',
    light: '#8A6321',
    glow: 'rgba(184, 137, 58, 0.28)',
    glowStrong: 'rgba(184, 137, 58, 0.65)',
    soft: 'rgba(184, 137, 58, 0.12)',
    border: 'rgba(184, 137, 58, 0.42)',
    veil: 'rgba(184, 137, 58, 0.16)',
  },
  {
    id: 'cobalt',
    label: 'Royal Cobalt',
    primary: '#1F3FB0',
    hover: '#2B51D4',
    light: '#1B3696',
    glow: 'rgba(31, 63, 176, 0.24)',
    glowStrong: 'rgba(31, 63, 176, 0.58)',
    soft: 'rgba(31, 63, 176, 0.10)',
    border: 'rgba(31, 63, 176, 0.36)',
    veil: 'rgba(31, 63, 176, 0.12)',
  },
  {
    id: 'emerald',
    label: 'Forest Emerald',
    primary: '#059669',
    hover: '#047857',
    light: '#065F46',
    glow: 'rgba(5, 150, 105, 0.24)',
    glowStrong: 'rgba(5, 150, 105, 0.56)',
    soft: 'rgba(5, 150, 105, 0.11)',
    border: 'rgba(5, 150, 105, 0.36)',
    veil: 'rgba(5, 150, 105, 0.12)',
  },
  {
    id: 'rose',
    label: 'Crimson Rose',
    primary: '#BE123C',
    hover: '#9F1239',
    light: '#9F1239',
    glow: 'rgba(190, 18, 60, 0.22)',
    glowStrong: 'rgba(190, 18, 60, 0.52)',
    soft: 'rgba(190, 18, 60, 0.10)',
    border: 'rgba(190, 18, 60, 0.36)',
    veil: 'rgba(190, 18, 60, 0.12)',
  },
  {
    id: 'indigo',
    label: 'Academic Indigo',
    primary: '#4338CA',
    hover: '#4F46E5',
    light: '#3730A3',
    glow: 'rgba(67, 56, 202, 0.24)',
    glowStrong: 'rgba(67, 56, 202, 0.56)',
    soft: 'rgba(67, 56, 202, 0.10)',
    border: 'rgba(67, 56, 202, 0.36)',
    veil: 'rgba(67, 56, 202, 0.12)',
  },
  {
    id: 'ink',
    label: 'Charcoal Ink',
    primary: '#141821',
    hover: '#2B3242',
    light: '#141821',
    glow: 'rgba(20, 24, 33, 0.20)',
    glowStrong: 'rgba(20, 24, 33, 0.45)',
    soft: 'rgba(20, 24, 33, 0.08)',
    border: 'rgba(20, 24, 33, 0.32)',
    veil: 'rgba(20, 24, 33, 0.08)',
  },
];

export function loadSavedAccentTheme(): AccentThemeId {
  try {
    const raw = localStorage.getItem(ACCENT_THEME_STORAGE_KEY);
    if (raw && ACCENT_THEMES.some((t) => t.id === raw)) {
      return raw as AccentThemeId;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return 'brass';
}

export function saveAccentTheme(id: AccentThemeId): void {
  try {
    localStorage.setItem(ACCENT_THEME_STORAGE_KEY, id);
  } catch {
    // Ignore storage access restrictions
  }
}

export function applyAccentTheme(id: AccentThemeId): AccentThemePreset {
  const preset = ACCENT_THEMES.find((t) => t.id === id) || ACCENT_THEMES[0];
  if (typeof document !== 'undefined') {
    const root = document.documentElement.style;
    root.setProperty('--accent-primary', preset.primary);
    root.setProperty('--accent-hover', preset.hover);
    root.setProperty('--accent-light', preset.light);
    root.setProperty('--accent-glow', preset.glow);
    root.setProperty('--accent-glow-strong', preset.glowStrong);
    root.setProperty('--accent-soft', preset.soft);
    root.setProperty('--accent-border', preset.border);
    root.setProperty('--accent-veil', preset.veil);
  }
  return preset;
}
