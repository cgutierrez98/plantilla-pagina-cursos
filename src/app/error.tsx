'use client';

import Link from 'next/link';
import { AlertTriangle, Cpu, RefreshCw } from 'lucide-react';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-red-200 shadow-sm p-8 text-center space-y-5">
        <div className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
            <Cpu className="h-4 w-4" />
            <span>Academia Nexa IA</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Algo no ha salido como esperábamos
          </h1>
          <p className="text-sm text-slate-600">
            Se ha producido un error inesperado al cargar esta vista. Puedes reintentarlo ahora o
            volver a la portada.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Reintentar</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
          >
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
