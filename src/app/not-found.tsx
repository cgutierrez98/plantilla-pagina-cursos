import Link from 'next/link';
import { ArrowLeft, Cpu, FileQuestion } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
        <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
          <FileQuestion className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
            <Cpu className="h-4 w-4" />
            <span>Academia Nexa IA</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Página no encontrada (404)</h1>
          <p className="text-sm text-slate-600">
            La ruta que buscas no existe o el recurso ha cambiado de ubicación.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver a la portada</span>
          </Link>
          <Link
            href="/campus"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
          >
            Ir al Aula Virtual
          </Link>
        </div>
      </div>
    </div>
  );
}
