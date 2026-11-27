import Stripe from 'stripe';
import { prisma } from './prisma';
import { sendWelcomeAndPurchaseEmails } from './mailer';

const secretKey = process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder';

export const stripe = new Stripe(secretKey, {
  apiVersion: '2025-02-24.acacia',
});

export function isLiveStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY || '';
  return key.startsWith('sk_') && !key.includes('placeholder');
}

export function isSandboxCheckoutEnabled(): boolean {
  return process.env.ALLOW_LOCAL_CHECKOUT_SANDBOX === 'true' && !isLiveStripeConfigured();
}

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

  // Idempotencia: si ya estaba pagado, no duplicamos matrícula ni correos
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

