export const APP_VERSION = 'v4.0.0';
export const DISMISSED_VERSION_KEY = 'prashnpatra_dismissed_version';

export interface PatchNoteCategory {
  id: string;
  icon: string;
  title: string;
  accent: string;
  summary: string;
  highlights?: string[];
}

export interface PatchNoteRelease {
  version: string;
  title: string;
  date: string;
  tagline: string;
  categories: PatchNoteCategory[];
}

/**
 * Add new releases at the top and bump APP_VERSION above whenever you ship an update.
 * Every user whose saved dismissed version differs from APP_VERSION will automatically
 * see the modal once on startup.
 */
export const PATCH_NOTES: PatchNoteRelease[] = [
  {
    version: 'v4.0.0',
    title: 'The Mega Classroom & Commerce Update',
    date: 'December 2026',
    tagline: 'Everything teachers need to plan, set, conduct, grade, and share — all in one smoked-glass studio.',
    categories: [
      {
        id: 'daily-update',
        icon: '📊',
        title: 'Daily Update & Rose Rockstar Upgrade',
        accent: 'emerald',
        summary:
          'Auto-fills Class VII ROSE timetable, scans handwritten register photos via AI Vision, adds the editable 🌟 Rose Rockstar reward row, exports styled Google Sheets (.xlsx), and downloads 1-click HD WhatsApp PNG Screenshots + Bilingual School Circulars.',
      },
      {
        id: 'commerce-vault',
        icon: '📚',
        title: 'Class 11 & 12 CBSE Commerce + All-Board Vault',
        accent: 'amber',
        summary:
          'Full support for Class 11 & 12 Accountancy & Economics (Journal, Ledger & Balance Sheet tables), multi-file (PDF, DOCX, Photos) & eBook link imports, plus PYQ Repeat & Student Trap badges.',
      },
      {
        id: 'exam-studio',
        icon: '📝',
        title: 'Next-Gen Exam Studio Tools',
        accent: 'indigo',
        summary:
          'Set A / B / C Auto-Shuffler, 1-Click OMR Bubble Sheet, AI Handwritten Answer Sheet Grader, Smartboard Viva & Random Roll-No. Mode, Junior Writing Lines (Class 1–5), HOD Pre-Check & Blueprint Matrix, 1-Page Revision Cheat-Sheet, Voice-to-Paper (Bolke Paper Banao), Remedial Booster Sheet, per-question Harder/Easier/Rephrase actions, Bilingual Glossary Box, Paper Border Presets, and Floating Math/Science Symbol Bar.',
      },
      {
        id: 'planner-utilities',
        icon: '📅',
        title: 'Visual Multi-Page Lesson Planner & School Utilities',
        accent: 'sky',
        summary:
          'SVG Concept Mind Maps, Period Completion Tracker with progress bar, Exam Hall Seating Plan & Desk Roll-No. Slips, Proxy Period 5-Min Worksheet, Staffroom Sticky Notes Pad, and Complete Chapter Pack PDF Bundle.',
      },
      {
        id: 'comfort-security',
        icon: '🛡️',
        title: 'Staffroom Comfort, Security & Spotify',
        accent: 'violet',
        summary:
          '3D Smoked-Glass Hero, Staffroom Privacy Blur (Alt+H), Confidential Zero-Save Mode, Auto-Rotating Free School AI Key Pool with live Key Status Pill, Spotify Login & Focus Dock, Installable Mobile App (PWA), and Live Accent Color Switcher.',
      },
    ],
  },
];
