'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { COURSE_CONFIG } from '@/lib/course-content';

export default function SandboxCheckoutPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/checkout/sandbox-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo procesar el pago de prueba');
        setLoading(false);
        return;
      }
      router.push(data.redirectUrl || `/checkout/exito?orderId=${orderId}`);
    } catch {
      setError('Error de conexión');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white text-slate-900 rounded-2xl shadow-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <CreditCard className="h-4 w-4" />
            </div>
            <span className="font-bold text-slate-900">Stripe Checkout (Modo Test Local)</span>
          </div>
          <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-800">
            TEST
          </span>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-slate-500">Pedido #{orderId}</p>
          <h1 className="text-lg font-bold text-slate-900">{COURSE_CONFIG.courseTitle}</h1>
          <p className="text-2xl font-extrabold text-indigo-600">{COURSE_CONFIG.priceFormatted}</p>
          <p className="text-xs text-slate-500">
            Pago único · IVA incluido (24,79 € + 5,20 € IVA)
          </p>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1">
          <p className="font-semibold text-slate-800 flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Verificación real de Webhook
          </p>
          <p>
            Al confirmar este pago de prueba, el servidor firma un evento{' '}
            <code>checkout.session.completed</code> con <code>STRIPE_WEBHOOK_SECRET</code> y lo
            envía al endpoint real <code>/api/webhooks/stripe</code>.
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleConfirm}
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="h-5 w-5" />
          <span>{loading ? 'Procesando webhook Stripe...' : 'Confirmar pago test (29,99 €)'}</span>
        </button>

        <div className="text-center">
          <Link
            href="/checkout?cancelled=1"
            className="text-xs text-slate-500 hover:text-slate-700 underline"
          >
            Cancelar y volver al checkout
          </Link>
        </div>

        <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1">
          <Lock className="h-3 w-3" />
          Para usar la pasarela externa de Stripe, añade tus claves en .env
        </p>
      </div>
    </div>
  );
}

