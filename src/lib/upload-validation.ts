export const MAX_VIDEO_BYTES = 500 * 1024 * 1024; // 500 MB
export const MAX_PDF_BYTES = 25 * 1024 * 1024; // 25 MB

const ALLOWED_VIDEO_TYPES = new Set(['video/mp4', 'video/webm']);
const ALLOWED_VIDEO_EXTENSIONS = ['.mp4', '.webm'];

const ALLOWED_PDF_TYPES = new Set(['application/pdf']);

export interface FileMeta {
  name: string;
  type: string;
  size: number;
}

export function validateVideoFile(file: FileMeta): { ok: true } | { ok: false; error: string } {
  const lowerName = file.name.toLowerCase();
  const hasValidExtension = ALLOWED_VIDEO_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!ALLOWED_VIDEO_TYPES.has(file.type) && !hasValidExtension) {
    return {
      ok: false,
      error: 'Formato de vídeo no permitido. Usa archivos MP4 o WebM.',
    };
  }

  if (file.type && !ALLOWED_VIDEO_TYPES.has(file.type)) {
    return {
      ok: false,
      error: `Tipo MIME de vídeo inválido (${file.type}). Solo se admiten video/mp4 y video/webm.`,
    };
  }

  if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
    return {
      ok: false,
      error: 'El vídeo debe pesar entre 1 byte y 500 MB.',
    };
  }

  return { ok: true };
}

export function validatePdfFile(
  file: FileMeta,
  buffer?: Buffer | Uint8Array
): { ok: true } | { ok: false; error: string } {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith('.pdf')) {
    return {
      ok: false,
      error: 'El manual debe tener extensión .pdf.',
    };
  }

  if (file.type && !ALLOWED_PDF_TYPES.has(file.type)) {
    return {
      ok: false,
      error: `Tipo MIME inválido (${file.type}). Solo se admiten archivos application/pdf.`,
    };
  }

  if (file.size <= 0 || file.size > MAX_PDF_BYTES) {
    return {
      ok: false,
      error: 'El PDF debe pesar entre 1 byte y 25 MB.',
    };
  }

  if (buffer) {
    const header = Buffer.from(buffer.subarray(0, 4)).toString('ascii');
    if (header !== '%PDF') {
      return {
        ok: false,
        error: 'El archivo no tiene una cabecera PDF válida.',
      };
    }
  }

  return { ok: true };
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}
