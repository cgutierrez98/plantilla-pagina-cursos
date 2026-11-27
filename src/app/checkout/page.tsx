'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, Check, Cpu, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { COURSE_CONFIG } from '@/lib/course-content';

function CheckoutInner() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const cancelled = searchParams.get('cancelled') === '1';
  const courseSlug = searchParams.get('course') || undefined;

  const [name, setName] = useState(session?.user?.name || '');
  const [email, setEmail] = useState(session?.user?.email || '');
  const [password, setPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [error, setError] = useState('');
  const [loginPromptUrl, setLoginPromptUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isLoggedIn = Boolean(session?.user?.email);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoginPromptUrl(null);

    if (!acceptTerms) {
      setError('Debes aceptar las Condiciones de Contratación y la Política de Privacidad.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isLoggedIn
            ? { ...(courseSlug ? { courseSlug } : {}) }
            : {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password,
                ...(courseSlug ? { courseSlug } : {}),
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo iniciar el pago.');
        if (data.code === 'ACCOUNT_EXISTS' && data.loginUrl) {
          setLoginPromptUrl(data.loginUrl);
        }
        setLoading(false);
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setError('Error de conexión con la pasarela de pago.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver al curso
          </Link>
          <div className="inline-flex items-center gap-2 text-sm font-bold text-slate-900">
            <Cpu className="h-5 w-5 text-indigo-600" />
            <span>{COURSE_CONFIG.brandName}</span>
          </div>
        </div>

        {cancelled && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
            El pago se canceló en Stripe. Puedes intentarlo de nuevo cuando quieras.
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Formulario 1 paso */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5"
          >
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Matrícula en 1 paso
              </span>
              <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
                Finalizar inscripción al curso
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                {isLoggedIn
                  ? `Conectado como ${session?.user?.email}. Activaremos el curso directamente en tu cuenta.`
                  : 'Crea tu cuenta de alumno en este mismo paso para recibir acceso inmediato tras el pago.'}
              </p>
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 space-y-2">
                <p>{error}</p>
                {loginPromptUrl && (
                  <Link
                    href={loginPromptUrl}
                    className="inline-block text-xs font-bold text-indigo-700 underline"
                  >
                    Iniciar sesión con mi cuenta ahora
                  </Link>
                )}
              </div>
            )}

            {!isLoggedIn && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nombre completo (figurará en tu Diploma PDF)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ej. Laura García Martínez"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="laura@correo.es"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Contraseña para tu Aula Virtual (mín. 8 caracteres)
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>
            )}

            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-indigo-600 rounded"
              />
              <span>
                Acepto las{' '}
                <Link href="/legal/condiciones" className="text-indigo-600 underline">
                  Condiciones de Contratación
                </Link>{' '}
                y la{' '}
                <Link href="/legal/privacidad" className="text-indigo-600 underline">
                  Política de Privacidad
                </Link>
                , solicitando acceso inmediato al contenido digital.
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl text-base font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <CreditCard className="h-5 w-5" />
              <span>
                {loading
                  ? 'Conectando con pasarela de pago...'
                  : `Pagar ${COURSE_CONFIG.priceFormatted} y acceder`}
              </span>
            </button>

            <p className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-emerald-600" />
              Pago cifrado SSL procesado mediante Stripe Checkout
            </p>
          </form>

          {/* Resumen del pedido */}
          <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Resumen del pedido
              </p>
              <h2 className="font-bold text-slate-900 mt-1">{COURSE_CONFIG.courseTitle}</h2>
            </div>

            <ul className="space-y-2.5 text-sm text-slate-600 border-y border-slate-100 py-4">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />8 módulos en vídeo HD (4h
                05min)
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                16 manuales PDF y plantillas descargables
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                Diploma PDF oficial verificable
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                Acceso de por vida sin suscripciones
              </li>
            </ul>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Base imponible</span>
                <span>{COURSE_CONFIG.basePriceFormatted}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>IVA (21 %)</span>
                <span>{COURSE_CONFIG.vatAmountFormatted}</span>
              </div>
              <div className="flex justify-between text-lg font-extrabold text-slate-900 pt-2 border-t border-slate-100">
                <span>Total pago único</span>
                <span>{COURSE_CONFIG.priceFormatted}</span>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3.5 flex items-start gap-2.5 text-xs text-emerald-900">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Cubierto por nuestra <strong>garantía de satisfacción de 15 días</strong>.
              </span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50" />}>
      <CheckoutInner />
    </Suspense>
  );
}
