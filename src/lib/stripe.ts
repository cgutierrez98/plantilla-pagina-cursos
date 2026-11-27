import Stripe from 'stripe';

export { fulfillPaidOrder } from '@/services/order.service';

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
