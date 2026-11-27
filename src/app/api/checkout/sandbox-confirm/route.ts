import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isSandboxCheckoutEnabled, stripe } from '@/lib/stripe';
import { POST as stripeWebhookHandler } from '@/app/api/webhooks/stripe/route';
import { sandboxConfirmSchema } from '@/schemas/checkout';

export async function POST(request: Request) {
  if (!isSandboxCheckoutEnabled()) {
    return NextResponse.json(
      { error: 'El modo sandbox local no está habilitado' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const parsed = sandboxConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'orderId inválido' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: parsed.data.orderId },
      include: { user: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 });
    }

    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';
    const sessionId = order.stripeSessionId || `cs_test_local_${order.id}`;
    const paymentIntentId = `pi_test_local_${order.id}`;

    const payload = JSON.stringify({
      id: `evt_local_${order.id}`,
      object: 'event',
      api_version: '2025-02-24.acacia',
      created: Math.floor(Date.now() / 1000),
      type: 'checkout.session.completed',
      data: {
        object: {
          id: sessionId,
          object: 'checkout.session',
          payment_status: 'paid',
          payment_intent: paymentIntentId,
          customer_email: order.user.email,
          metadata: {
            orderId: order.id,
            userId: order.userId,
            courseId: order.courseId,
          },
        },
      },
    });

    const header = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: webhookSecret,
    });

    const internalRequest = new Request('http://localhost/api/webhooks/stripe', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'stripe-signature': header,
      },
      body: payload,
    });

    const webhookResponse = await stripeWebhookHandler(internalRequest);
    if (!webhookResponse.ok) {
      const errData = await webhookResponse.json().catch(() => ({}));
      return NextResponse.json(
        { error: errData.error || 'Fallo al verificar el webhook de Stripe' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      redirectUrl: `/checkout/exito?orderId=${order.id}&session_id=${encodeURIComponent(sessionId)}`,
    });
  } catch (err) {
    console.error('[SandboxConfirm] Error:', err);
    return NextResponse.json({ error: 'Error al confirmar el pago de prueba' }, { status: 500 });
  }
}
