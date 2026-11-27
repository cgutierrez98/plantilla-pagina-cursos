import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Calendar,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  User,
} from 'lucide-react';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function VerifyCertificatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const certificate = await prisma.certificate.findUnique({
    where: { code },
  });

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Academia Nexa IA
          </Link>
          <Link
            href="/verify"
            className="text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            Verificar otro código
          </Link>
        </div>

        {certificate ? (
          <div className="bg-white rounded-3xl border border-emerald-200 shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 px-8 py-6 text-white flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                  <ShieldCheck className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Certificado Auténtico y Verificado
                  </p>
                  <h1 className="text-lg font-bold">Academia Nexa IA</h1>
                </div>
              </div>
              <Award className="h-8 w-8 text-amber-300 hidden sm:block" />
            </div>

            <div className="p-8 space-y-6">
              <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 text-sm font-medium">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>
                  Este diploma ha sido emitido oficialmente tras completar el 100 % del programa.
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-indigo-600" />
                    Titular del Diploma
                  </p>
                  <p className="text-lg font-bold text-slate-900">{certificate.studentName}</p>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-indigo-600" />
                    Fecha de Emisión
                  </p>
                  <p className="text-lg font-bold text-slate-900">
                    {certificate.issuedAt.toLocaleDateString('es-ES', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-5 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Programa Acreditado
                </p>
                <p className="text-base sm:text-lg font-bold text-slate-900">
                  {certificate.courseTitle}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Cpu className="h-4 w-4 text-indigo-600" />
                  Código único UUID:
                </span>
                <code className="font-mono font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                  {certificate.code}
                </code>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-8 text-center space-y-4">
            <div className="h-14 w-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-8 w-8" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">Certificado no encontrado</h1>
            <p className="text-sm text-slate-600">
              No existe ningún diploma emitido con el código <code>{code}</code>. Verifica que lo
              hayas copiado correctamente sin espacios adicionales.
            </p>
            <Link
              href="/verify"
              className="inline-block px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Intentar con otro código
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
