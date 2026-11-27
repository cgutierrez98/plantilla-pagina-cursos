import { prisma } from '@/lib/prisma';
import { sendWelcomeAndPurchaseEmails } from '@/lib/mailer';

export function calculateVatBreakdown(priceCents: number, vatRatePercent: number) {
  const baseAmountCents = Math.round(priceCents / (1 + vatRatePercent / 100));
  const vatAmountCents = priceCents - baseAmountCents;
  return {
    amountCents: priceCents,
    baseAmountCents,
    vatAmountCents,
  };
}

/**
 * Procesa de forma idempotente un pedido pagado:
 * marca Order como PAID, activa Enrollment y dispara los correos de bienvenida/recibo.
 */
export async function fulfillPaidOrder(params: {
  orderId: string;
  stripeSessionId?: string | null;
  stripePaymentIntentId?: string | null;
}) {
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      user: true,
      course: true,
    },
  });

  if (!order) {
    throw new Error(`Pedido no encontrado: ${params.orderId}`);
  }

  if (order.status === 'PAID') {
    await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: order.userId,
          courseId: order.courseId,
        },
      },
      update: {},
      create: {
        userId: order.userId,
        courseId: order.courseId,
      },
    });
    return order;
  }

  const updatedOrder = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
        ...(params.stripeSessionId ? { stripeSessionId: params.stripeSessionId } : {}),
        ...(params.stripePaymentIntentId
          ? { stripePaymentIntentId: params.stripePaymentIntentId }
          : {}),
      },
    });

    await tx.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: order.userId,
          courseId: order.courseId,
        },
      },
      update: {},
      create: {
        userId: order.userId,
        courseId: order.courseId,
      },
    });

    return updated;
  });

  await sendWelcomeAndPurchaseEmails({
    recipientName: order.user.name,
    recipientEmail: order.user.email,
    courseTitle: order.course.title,
    orderId: order.id,
    amountFormatted: `${(order.amountCents / 100).toFixed(2).replace('.', ',')} €`,
  });

  return updatedOrder;
}

/**
 * Procesa un reembolso desde Stripe (`charge.refunded`):
 * marca el pedido como REFUNDED y revoca la matrícula correspondiente.
 */
export async function refundOrderByPaymentIntent(paymentIntentId: string) {
  const order = await prisma.order.findFirst({
    where: { stripePaymentIntentId: paymentIntentId },
  });

  if (!order || order.status === 'REFUNDED') {
    return order;
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: order.id },
      data: { status: 'REFUNDED' },
    });

    await tx.enrollment.deleteMany({
      where: {
        userId: order.userId,
        courseId: order.courseId,
      },
    });

    return updated;
  });
}

/**
 * Marca como FAILED un pedido PENDING cuya sesión Stripe expiró (`checkout.session.expired`).
 */
export async function expireOrderBySessionId(stripeSessionId: string) {
  return prisma.order.updateMany({
    where: {
      stripeSessionId,
      status: 'PENDING',
    },
    data: {
      status: 'FAILED',
    },
  });
}
