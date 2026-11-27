import { describe, expect, it } from 'vitest';
import { maskEmail, validatePdfFile, validateVideoFile } from '@/lib/upload-validation';

describe('Upload Validation & PII Masking', () => {
  it('valida vídeos MP4/WebM y rechaza formatos o tamaños inválidos', () => {
    expect(
      validateVideoFile({ name: 'clase-01.mp4', type: 'video/mp4', size: 1024 * 1024 }).ok
    ).toBe(true);
    expect(
      validateVideoFile({ name: 'malware.exe', type: 'application/x-msdownload', size: 100 }).ok
    ).toBe(false);
    expect(
      validateVideoFile({ name: 'gigante.mp4', type: 'video/mp4', size: 600 * 1024 * 1024 }).ok
    ).toBe(false);
  });

  it('valida PDFs comprobando extensión, MIME, tamaño y cabecera %PDF', () => {
    const validPdf = Buffer.from('%PDF-1.7\n...');
    const fakePdf = Buffer.from('NOT-A-PDF');

    expect(
      validatePdfFile({ name: 'manual.pdf', type: 'application/pdf', size: 2048 }, validPdf).ok
    ).toBe(true);

    expect(
      validatePdfFile({ name: 'manual.pdf', type: 'application/pdf', size: 2048 }, fakePdf).ok
    ).toBe(false);

    expect(
      validatePdfFile({ name: 'manual.txt', type: 'text/plain', size: 512 }, validPdf).ok
    ).toBe(false);
  });

  it('enmascara direcciones de correo correctamente', () => {
    expect(maskEmail('laura.garcia@correo.es')).toBe('la**********@correo.es');
    expect(maskEmail('ab@x.es')).toBe('ab**@x.es');
  });
});
