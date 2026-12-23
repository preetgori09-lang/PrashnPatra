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
    light: '#E2BE79',
    glow: 'rgba(184, 137, 58, 0.30)',
    glowStrong: 'rgba(184, 137, 58, 0.65)',
    soft: 'rgba(184, 137, 58, 0.14)',
    border: 'rgba(184, 137, 58, 0.42)',
    veil: 'rgba(184, 137, 58, 0.18)',
  },
  {
    id: 'cobalt',
    label: 'Royal Cobalt',
    primary: '#2563EB',
    hover: '#3B82F6',
    light: '#93C5FD',
    glow: 'rgba(37, 99, 235, 0.30)',
    glowStrong: 'rgba(59, 130, 246, 0.62)',
    soft: 'rgba(59, 130, 246, 0.14)',
    border: 'rgba(96, 165, 250, 0.40)',
    veil: 'rgba(59, 130, 246, 0.16)',
  },
  {
    id: 'emerald',
    label: 'Forest Emerald',
    primary: '#059669',
    hover: '#10B981',
    light: '#6EE7B7',
    glow: 'rgba(16, 185, 129, 0.28)',
    glowStrong: 'rgba(16, 185, 129, 0.60)',
    soft: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(52, 211, 153, 0.38)',
    veil: 'rgba(16, 185, 129, 0.16)',
  },
  {
    id: 'rose',
    label: 'Crimson Rose',
    primary: '#E11D48',
    hover: '#F43F5E',
    light: '#FDA4AF',
    glow: 'rgba(225, 29, 72, 0.28)',
    glowStrong: 'rgba(244, 63, 94, 0.58)',
    soft: 'rgba(244, 63, 94, 0.14)',
    border: 'rgba(251, 113, 133, 0.38)',
    veil: 'rgba(244, 63, 94, 0.16)',
  },
  {
    id: 'indigo',
    label: 'Academic Indigo',
    primary: '#4F46E5',
    hover: '#6366F1',
    light: '#A5B4FC',
    glow: 'rgba(99, 102, 241, 0.30)',
    glowStrong: 'rgba(129, 140, 248, 0.60)',
    soft: 'rgba(99, 102, 241, 0.15)',
    border: 'rgba(129, 140, 248, 0.40)',
    veil: 'rgba(99, 102, 241, 0.16)',
  },
  {
    id: 'ink',
    label: 'Smoked Silver',
    primary: '#64748B',
    hover: '#94A3B8',
    light: '#E2E8F0',
    glow: 'rgba(148, 163, 184, 0.26)',
    glowStrong: 'rgba(226, 232, 240, 0.48)',
    soft: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(226, 232, 240, 0.30)',
    veil: 'rgba(148, 163, 184, 0.14)',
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
