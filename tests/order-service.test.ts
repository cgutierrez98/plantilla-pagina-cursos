import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockFindUnique = vi.fn();
const mockUpdate = vi.fn();
const mockUpsert = vi.fn();
const mockTransaction = vi.fn();
const mockSendEmails = vi.fn();

vi.mock('@/lib/prisma', () => ({
  prisma: {
    order: { findUnique: mockFindUnique },
    enrollment: { upsert: mockUpsert },
    $transaction: mockTransaction,
  },
}));

vi.mock('@/lib/mailer', () => ({
  sendWelcomeAndPurchaseEmails: mockSendEmails,
}));

describe('Order Fulfillment Service (fulfillPaidOrder)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('marca el pedido PENDING como PAID, crea la matrícula y envía correos', async () => {
    const { fulfillPaidOrder } = await import('@/services/order.service');

    mockFindUnique.mockResolvedValue({
      id: 'ord_1',
      userId: 'usr_1',
      courseId: 'crs_1',
      amountCents: 2999,
      status: 'PENDING',
      user: { name: 'Laura García', email: 'laura@correo.es' },
      course: { title: 'IA Generativa Profesional' },
    });

    mockTransaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        order: { update: mockUpdate.mockResolvedValue({ id: 'ord_1', status: 'PAID' }) },
        enrollment: { upsert: mockUpsert.mockResolvedValue({ id: 'enr_1' }) },
      })
    );

    const res = await fulfillPaidOrder({
      orderId: 'ord_1',
      stripeSessionId: 'cs_test_123',
      stripePaymentIntentId: 'pi_test_123',
    });

    expect(res.status).toBe('PAID');
    expect(mockUpdate).toHaveBeenCalledTimes(1);
    expect(mockUpsert).toHaveBeenCalledTimes(1);
    expect(mockSendEmails).toHaveBeenCalledWith({
      recipientName: 'Laura García',
      recipientEmail: 'laura@correo.es',
      courseTitle: 'IA Generativa Profesional',
      orderId: 'ord_1',
      amountFormatted: '29,99 €',
    });
  });

  it('es idempotente si el pedido ya estaba PAID (no duplica emails ni cobra de nuevo)', async () => {
    const { fulfillPaidOrder } = await import('@/services/order.service');

    mockFindUnique.mockResolvedValue({
      id: 'ord_2',
      userId: 'usr_2',
      courseId: 'crs_1',
      amountCents: 2999,
      status: 'PAID',
      user: { name: 'Carlos', email: 'carlos@correo.es' },
      course: { title: 'IA Generativa Profesional' },
    });

    const res = await fulfillPaidOrder({ orderId: 'ord_2' });

    expect(res.status).toBe('PAID');
    expect(mockTransaction).not.toHaveBeenCalled();
    expect(mockUpsert).toHaveBeenCalledTimes(1);
    expect(mockSendEmails).not.toHaveBeenCalled();
  });

  it('lanza error si el pedido no existe', async () => {
    const { fulfillPaidOrder } = await import('@/services/order.service');
    mockFindUnique.mockResolvedValue(null);

    await expect(fulfillPaidOrder({ orderId: 'ord_missing' })).rejects.toThrow(
      'Pedido no encontrado: ord_missing'
    );
  });
});
