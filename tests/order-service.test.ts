import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockFindUnique = vi.fn();
const mockFindFirst = vi.fn();
const mockUpdate = vi.fn();
const mockUpdateMany = vi.fn();
const mockUpsert = vi.fn();
const mockDeleteMany = vi.fn();
const mockTransaction = vi.fn();
const mockSendEmails = vi.fn();

vi.mock('@/lib/prisma', () => ({
  prisma: {
    order: {
      findUnique: mockFindUnique,
      findFirst: mockFindFirst,
      updateMany: mockUpdateMany,
    },
    enrollment: { upsert: mockUpsert, deleteMany: mockDeleteMany },
    $transaction: mockTransaction,
  },
}));

vi.mock('@/lib/mailer', () => ({
  sendWelcomeAndPurchaseEmails: mockSendEmails,
}));

describe('Order Fulfillment, Refund & Expiration Services', () => {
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

  it('procesa un reembolso (charge.refunded) marcando REFUNDED y revocando la matrícula', async () => {
    const { refundOrderByPaymentIntent } = await import('@/services/order.service');

    mockFindFirst.mockResolvedValue({
      id: 'ord_ref_1',
      userId: 'usr_9',
      courseId: 'crs_1',
      status: 'PAID',
    });

    mockTransaction.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        order: { update: mockUpdate.mockResolvedValue({ id: 'ord_ref_1', status: 'REFUNDED' }) },
        enrollment: { deleteMany: mockDeleteMany.mockResolvedValue({ count: 1 }) },
      })
    );

    const res = await refundOrderByPaymentIntent('pi_refund_1');
    expect(res?.status).toBe('REFUNDED');
    expect(mockDeleteMany).toHaveBeenCalledWith({
      where: { userId: 'usr_9', courseId: 'crs_1' },
    });
  });

  it('marca como FAILED los pedidos PENDING cuya sesión Stripe expira', async () => {
    const { expireOrderBySessionId } = await import('@/services/order.service');
    mockUpdateMany.mockResolvedValue({ count: 1 });

    await expireOrderBySessionId('cs_expired_1');
    expect(mockUpdateMany).toHaveBeenCalledWith({
      where: { stripeSessionId: 'cs_expired_1', status: 'PENDING' },
      data: { status: 'FAILED' },
    });
  });
});
