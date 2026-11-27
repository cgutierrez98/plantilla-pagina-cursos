import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { fulfillPaidOrder, stripe } from '@/lib/stripe';
import { expireOrderBySessionId, refundOrderByPaymentIntent } from '@/services/order.service';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const signature = request.headers.get('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: 'Falta firma criptográfica de Stripe o secreto de webhook' },
      { status: 400 }
    );
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firma inválida';
    console.error('[Stripe Webhook] Firma rechazada:', message);
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${message}` },
      { status: 400 }
    );
  }

  try {
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId;

      if (!orderId) {
        console.warn('[Stripe Webhook] checkout.session.completed sin metadata.orderId');
        return NextResponse.json({ received: true });
      }

      await fulfillPaidOrder({
        orderId,
        stripeSessionId: session.id,
        stripePaymentIntentId:
          typeof session.payment_intent === 'string'
            ? session.payment_intent
            : (session.payment_intent?.id ?? null),
      });
    } else if (event.type === 'charge.refunded') {
      const charge = event.data.object as Stripe.Charge;
      const paymentIntentId =
        typeof charge.payment_intent === 'string'
          ? charge.payment_intent
          : (charge.payment_intent?.id ?? null);

      if (paymentIntentId) {
        await refundOrderByPaymentIntent(paymentIntentId);
      }
    } else if (event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.id) {
        await expireOrderBySessionId(session.id);
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[Stripe Webhook] Error procesando evento:', err);
    return NextResponse.json({ error: 'Error interno procesando el webhook' }, { status: 500 });
  }
}
