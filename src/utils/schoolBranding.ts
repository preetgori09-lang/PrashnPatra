export interface SchoolBranding {
  logoDataUrl: string;
  watermarkEnabled: boolean;
  watermarkText: string;
}

export const SCHOOL_BRANDING_STORAGE_KEY = 'prashnapatra_school_branding_v1';

export const DEFAULT_SCHOOL_BRANDING: SchoolBranding = {
  logoDataUrl: '',
  watermarkEnabled: false,
  watermarkText: 'CONFIDENTIAL • SCHOOL COPY',
};

export function loadSchoolBranding(): SchoolBranding {
  try {
    const raw = localStorage.getItem(SCHOOL_BRANDING_STORAGE_KEY);
    if (!raw) return DEFAULT_SCHOOL_BRANDING;
    const parsed = JSON.parse(raw) as Partial<SchoolBranding>;
    return {
      logoDataUrl: typeof parsed.logoDataUrl === 'string' ? parsed.logoDataUrl : '',
      watermarkEnabled: Boolean(parsed.watermarkEnabled),
      watermarkText:
        typeof parsed.watermarkText === 'string' && parsed.watermarkText.trim()
          ? parsed.watermarkText
          : DEFAULT_SCHOOL_BRANDING.watermarkText,
    };
  } catch {
    return DEFAULT_SCHOOL_BRANDING;
  }
}

export function saveSchoolBranding(branding: SchoolBranding): void {
  try {
    localStorage.setItem(SCHOOL_BRANDING_STORAGE_KEY, JSON.stringify(branding));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Compresses an uploaded school logo image into a crisp, compact data URL
 * (max 280px side) suitable for localStorage persistence and sharp A4 print rendering.
 */
export function compressLogoImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (PNG, JPG, or WebP).'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Logo file is too large (max 8 MB).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read logo image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid logo image.'));
      img.onload = () => {
        const maxSide = 280;
        let width = img.naturalWidth || maxSide;
        let height = img.naturalHeight || maxSide;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        // Preserve transparency for PNG logos
        const dataUrl = canvas.toDataURL('image/png', 0.9);
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
