'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface CheckoutAutoRefreshProps {
  orderId: string;
  sessionId?: string;
}

export function CheckoutAutoRefresh({ orderId, sessionId }: CheckoutAutoRefreshProps) {
  const router = useRouter();

  useEffect(() => {
    let attempts = 0;
    const maxAttempts = 15;

    const timer = window.setInterval(async () => {
      attempts += 1;
      if (attempts > maxAttempts) {
        window.clearInterval(timer);
        return;
      }

      try {
        const params = new URLSearchParams({ orderId });
        if (sessionId) params.set('session_id', sessionId);
        const res = await fetch(`/api/checkout/status?${params.toString()}`);
        if (!res.ok) return;
        const data = (await res.json()) as { status?: string };
        if (data.status === 'PAID') {
          window.clearInterval(timer);
          router.refresh();
        }
      } catch {
        // reintentar en el siguiente ciclo
      }
    }, 2000);

    return () => window.clearInterval(timer);
  }, [orderId, sessionId, router]);

  return null;
}
