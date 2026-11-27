import { describe, expect, it } from 'vitest';
import { stripe } from '@/lib/stripe';

describe('Stripe Webhook Cryptographic Verification', () => {
  const secret = 'whsec_test_secret_academia_nexa_ia';

  it('acepta un evento checkout.session.completed firmado correctamente', () => {
    const payload = JSON.stringify({
      id: 'evt_test_valid',
      object: 'event',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_123',
          metadata: { orderId: 'ord_123' },
        },
      },
    });

    const header = stripe.webhooks.generateTestHeaderString({ payload, secret });
    const event = stripe.webhooks.constructEvent(payload, header, secret);

    expect(event.id).toBe('evt_test_valid');
    expect(event.type).toBe('checkout.session.completed');
  });

  it('rechaza un payload manipulado o una firma inválida', () => {
    const payload = JSON.stringify({ id: 'evt_test_valid', type: 'checkout.session.completed' });
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret });

    expect(() =>
      stripe.webhooks.constructEvent(
        payload.replace('evt_test_valid', 'evt_tampered'),
        header,
        secret
      )
    ).toThrow();

    expect(() => stripe.webhooks.constructEvent(payload, header, 'whsec_wrong_secret')).toThrow();
  });
});
