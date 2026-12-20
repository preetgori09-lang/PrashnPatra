export const MAX_REFERENCE_FILE_MB = 10;
export const MAX_REFERENCE_FILE_BYTES = MAX_REFERENCE_FILE_MB * 1024 * 1024;

export const MAX_HANDWRITTEN_IMAGE_MB = 6;
export const MAX_HANDWRITTEN_IMAGE_BYTES = MAX_HANDWRITTEN_IMAGE_MB * 1024 * 1024;

export const MAX_BACKUP_JSON_MB = 10;
export const MAX_BACKUP_JSON_BYTES = MAX_BACKUP_JSON_MB * 1024 * 1024;

const REFERENCE_ALLOWED_EXTS = ['.pdf', '.docx', '.txt', '.md', '.jpg', '.jpeg', '.png', '.webp'];
const REFERENCE_ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/markdown',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const HANDWRITTEN_ALLOWED_EXTS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
const HANDWRITTEN_ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

function getExtension(fileName: string): string {
  const idx = fileName.lastIndexOf('.');
  return idx >= 0 ? fileName.slice(idx).toLowerCase() : '';
}

function formatMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateReferenceFile(file: File): void {
  const ext = getExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  const extAllowed = REFERENCE_ALLOWED_EXTS.includes(ext);
  const mimeAllowed = mime ? REFERENCE_ALLOWED_MIMES.has(mime) : extAllowed;

  if (!extAllowed || !mimeAllowed) {
    throw new Error(
      `Unsupported file type "${file.name}". Please upload .pdf, .docx, .txt, .md, .jpg, .png, or .webp files only.`
    );
  }

  if (file.size <= 0) {
    throw new Error(`"${file.name}" appears to be empty.`);
  }

  if (file.size > MAX_REFERENCE_FILE_BYTES) {
    throw new Error(
      `"${file.name}" is ${formatMb(file.size)}. Maximum allowed size for reference files is ${MAX_REFERENCE_FILE_MB} MB.`
    );
  }
}

export function validateHandwrittenPhotoFile(file: File): void {
  const ext = getExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  const extAllowed = HANDWRITTEN_ALLOWED_EXTS.includes(ext);
  const mimeAllowed = mime ? HANDWRITTEN_ALLOWED_MIMES.has(mime) || mime.startsWith('image/') : extAllowed;

  if ((!extAllowed && !mime.startsWith('image/')) || !mimeAllowed || ext === '.svg' || mime === 'image/svg+xml') {
    throw new Error(
      `Unsupported photo format "${file.name}". Please upload a .jpg, .png, or .webp photo.`
    );
  }

  if (file.size <= 0) {
    throw new Error(`"${file.name}" appears to be empty.`);
  }

  if (file.size > MAX_HANDWRITTEN_IMAGE_BYTES) {
    throw new Error(
      `Photo "${file.name}" is ${formatMb(file.size)}. Maximum allowed size for Daily Update photos is ${MAX_HANDWRITTEN_IMAGE_MB} MB.`
    );
  }
}

export function validateBackupJsonFile(file: File): void {
  const ext = getExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  if (ext !== '.json' && mime !== 'application/json' && mime !== 'text/json') {
    throw new Error(`"${file.name}" is not a .json backup file.`);
  }

  if (file.size <= 0) {
    throw new Error(`Backup file "${file.name}" is empty.`);
  }

  if (file.size > MAX_BACKUP_JSON_BYTES) {
    throw new Error(
      `Backup file "${file.name}" is ${formatMb(file.size)}. Maximum allowed size is ${MAX_BACKUP_JSON_MB} MB.`
    );
  }
}
