export type AccentThemeId =
  | 'indigo'
  | 'emerald'
  | 'rose'
  | 'amber'
  | 'cyan'
  | 'violet';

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

export const ACCENT_THEME_STORAGE_KEY = 'prashnapatra_accent_theme_v1';

export const ACCENT_THEMES: AccentThemePreset[] = [
  {
    id: 'indigo',
    label: 'Royal Indigo',
    primary: '#4F46E5',
    hover: '#6366F1',
    light: '#A5B4FC',
    glow: 'rgba(79, 70, 229, 0.34)',
    glowStrong: 'rgba(129, 140, 248, 0.85)',
    soft: 'rgba(79, 70, 229, 0.16)',
    border: 'rgba(99, 102, 241, 0.42)',
    veil: 'rgba(79, 70, 229, 0.24)',
  },
  {
    id: 'emerald',
    label: 'Emerald Mint',
    primary: '#10B981',
    hover: '#34D399',
    light: '#6EE7B7',
    glow: 'rgba(16, 185, 129, 0.34)',
    glowStrong: 'rgba(52, 211, 153, 0.85)',
    soft: 'rgba(16, 185, 129, 0.16)',
    border: 'rgba(16, 185, 129, 0.42)',
    veil: 'rgba(16, 185, 129, 0.22)',
  },
  {
    id: 'rose',
    label: 'Rose Pink',
    primary: '#F43F5E',
    hover: '#FB7185',
    light: '#FDA4AF',
    glow: 'rgba(244, 63, 94, 0.34)',
    glowStrong: 'rgba(251, 113, 133, 0.85)',
    soft: 'rgba(244, 63, 94, 0.16)',
    border: 'rgba(244, 63, 94, 0.42)',
    veil: 'rgba(244, 63, 94, 0.22)',
  },
  {
    id: 'amber',
    label: 'Amber Gold',
    primary: '#F59E0B',
    hover: '#FBBF24',
    light: '#FDE68A',
    glow: 'rgba(245, 158, 11, 0.34)',
    glowStrong: 'rgba(251, 191, 36, 0.85)',
    soft: 'rgba(245, 158, 11, 0.16)',
    border: 'rgba(245, 158, 11, 0.42)',
    veil: 'rgba(245, 158, 11, 0.2)',
  },
  {
    id: 'cyan',
    label: 'Electric Cyan',
    primary: '#06B6D4',
    hover: '#22D3EE',
    light: '#67E8F9',
    glow: 'rgba(6, 182, 212, 0.34)',
    glowStrong: 'rgba(34, 211, 238, 0.85)',
    soft: 'rgba(6, 182, 212, 0.16)',
    border: 'rgba(6, 182, 212, 0.42)',
    veil: 'rgba(6, 182, 212, 0.22)',
  },
  {
    id: 'violet',
    label: 'Royal Violet',
    primary: '#8B5CF6',
    hover: '#A78BFA',
    light: '#C4B5FD',
    glow: 'rgba(139, 92, 246, 0.34)',
    glowStrong: 'rgba(167, 139, 250, 0.85)',
    soft: 'rgba(139, 92, 246, 0.16)',
    border: 'rgba(139, 92, 246, 0.42)',
    veil: 'rgba(139, 92, 246, 0.24)',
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
  return 'indigo';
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
