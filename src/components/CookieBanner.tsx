'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Cookie, Settings2, ShieldCheck, X } from 'lucide-react';

interface ConsentState {
  essential: true;
  analytics: boolean;
  savedAt: string;
}

const STORAGE_KEY = 'nexa_cookie_consent';

export function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) {
          setVisible(true);
        } else {
          const parsed = JSON.parse(saved) as ConsentState;
          setAnalyticsEnabled(Boolean(parsed.analytics));
        }
      } catch {
        setVisible(true);
      }
    }, 0);

    const handleOpen = () => {
      setVisible(true);
      setShowCustomize(true);
    };

    window.addEventListener('open-cookie-settings', handleOpen);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('open-cookie-settings', handleOpen);
    };
  }, []);

  const persistConsent = (analytics: boolean) => {
    const payload: ConsentState = {
      essential: true,
      analytics,
      savedAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      document.cookie = `${STORAGE_KEY}=${encodeURIComponent(
        JSON.stringify({ essential: true, analytics })
      )}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      // ignorar si el almacenamiento está restringido
    }
    setAnalyticsEnabled(analytics);
    setVisible(false);
    setShowCustomize(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-6 sm:max-w-lg z-50 animate-fade-slide-up">
      <div className="bg-slate-900 text-white rounded-2xl border border-slate-700/80 shadow-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
              <Cookie className="h-5 w-5 text-indigo-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold">Tu privacidad en Academia Nexa IA</h3>
              <p className="text-xs text-slate-400">Cumplimiento RGPD y LSSI-CE</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => persistConsent(false)}
            aria-label="Cerrar aviso de cookies"
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          Utilizamos cookies técnicas estrictamente necesarias para gestionar tu sesión en el Aula
          Virtual y el checkout seguro. Puedes aceptar cookies analíticas opcionales o configurar
          tus preferencias.{' '}
          <Link href="/legal/cookies" className="text-indigo-300 underline hover:text-indigo-200">
            Política de Cookies
          </Link>
          .
        </p>

        {showCustomize && (
          <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3.5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-white flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-400" />
                  Cookies técnicas necesarias
                </p>
                <p className="text-slate-400">Autenticación, seguridad CSRF y carrito.</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-semibold">
                Siempre activas
              </span>
            </div>

            <label className="flex items-center justify-between gap-3 pt-2 border-t border-slate-700 cursor-pointer">
              <div>
                <p className="font-semibold text-white">Cookies analíticas agregadas</p>
                <p className="text-slate-400">Medición anónima para mejorar el campus.</p>
              </div>
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                className="h-4 w-4 accent-indigo-500 rounded cursor-pointer"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          {!showCustomize ? (
            <button
              type="button"
              onClick={() => setShowCustomize(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Configurar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => persistConsent(analyticsEnabled)}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-700 hover:bg-slate-600 text-white transition-colors cursor-pointer"
            >
              Guardar preferencias
            </button>
          )}
          <button
            type="button"
            onClick={() => persistConsent(false)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
          >
            Rechazar opcionales
          </button>
          <button
            type="button"
            onClick={() => persistConsent(true)}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm transition-colors cursor-pointer"
          >
            Aceptar todas
          </button>
        </div>
      </div>
    </div>
  );
}
