import { describe, expect, it } from 'vitest';
import { generateCertificatePdf, generateManualPdf } from '@/lib/pdf';

describe('PDF Generation (pdf-lib)', () => {
  it('genera un diploma PDF válido soportando tildes, ñ, € y normalización Unicode', async () => {
    const buffer = await generateCertificatePdf({
      studentName: 'María José Núñez Peña — 100%',
      courseTitle: 'IA Generativa y Automatización Profesional → De Cero a Producción (€)',
      issuedAt: new Date('2026-11-27T10:00:00Z'),
      code: '11111111-2222-4333-8444-555555555555',
      verifyUrl: 'http://localhost:3000/verify/11111111-2222-4333-8444-555555555555',
    });

    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(buffer.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(buffer.length).toBeGreaterThan(1500);
  });

  it('genera un manual PDF válido para módulos del curso', async () => {
    const buffer = await generateManualPdf({
      moduleNumber: 8,
      moduleTitle: 'Automatización sin código → Flujos IA',
      resourceTitle: 'Planos de 5 automatizaciones listas para replicar',
      description: 'Diagramas paso a paso para Make, Zapier o n8n.',
      summary: 'Disparador → Procesado con IA → Acción final.',
      keyTakeaways: ['Validación JSON limpia', 'Control de costes y alertas'],
      exerciseTitle: 'Diseño de flujo automático',
      exerciseInstructions: 'Conecta un formulario con clasificación por IA y envío por email.',
    });

    expect(buffer.subarray(0, 4).toString('ascii')).toBe('%PDF');
    expect(buffer.length).toBeGreaterThan(1500);
  });
});
