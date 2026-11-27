import { describe, expect, it } from 'vitest';
import {
  calculateProgressSummary,
  formatBytesLabel,
  parseDurationSeconds,
} from '@/services/course.service';
import { calculateVatBreakdown } from '@/services/order.service';
import { formatEur } from '@/lib/course-content';

describe('Course & Order Domain Services', () => {
  it('convierte duración MM:SS a segundos correctamente', () => {
    expect(parseDurationSeconds('22:10')).toBe(1330);
    expect(parseDurationSeconds('05:00')).toBe(300);
    expect(parseDurationSeconds('formato-invalido')).toBe(1500);
  });

  it('calcula el porcentaje de progreso y estado 100 %', () => {
    expect(calculateProgressSummary(7, 8)).toEqual({
      completedCount: 7,
      totalPublished: 8,
      percent: 88,
      allCompleted: false,
    });
    expect(calculateProgressSummary(8, 8)).toEqual({
      completedCount: 8,
      totalPublished: 8,
      percent: 100,
      allCompleted: true,
    });
    expect(calculateProgressSummary(0, 0)).toEqual({
      completedCount: 0,
      totalPublished: 0,
      percent: 0,
      allCompleted: false,
    });
  });

  it('formatea tamaños de archivo en KB y MB en español', () => {
    expect(formatBytesLabel(5120)).toBe('5 KB');
    expect(formatBytesLabel(1572864)).toBe('1,5 MB');
  });

  it('calcula correctamente el desglose fiscal de 29,99 € (21 % IVA)', () => {
    expect(calculateVatBreakdown(2999, 21)).toEqual({
      amountCents: 2999,
      baseAmountCents: 2479,
      vatAmountCents: 520,
    });
    expect(formatEur(2999)).toBe('29,99 €');
    expect(formatEur(2479)).toBe('24,79 €');
    expect(formatEur(520)).toBe('5,20 €');
  });
});
