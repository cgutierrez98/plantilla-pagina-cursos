import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, Cpu, Mail, ShieldAlert } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { formatEur } from '@/lib/course-content';
import { maskEmail } from '@/lib/upload-validation';
import { CheckoutAutoRefresh } from '@/components/CheckoutAutoRefresh';

export const dynamic = 'force-dynamic';

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; session_id?: string }>;
}) {
  const { orderId, session_id: sessionId } = await searchParams;
  const session = await auth();

  const order = orderId
    ? await prisma.order.findUnique({
        where: { id: orderId },
        include: { user: true, course: true },
      })
    : null;

  const isOwner = Boolean(session?.user?.id && order && session.user.id === order.userId);
  const hasMatchingSession = Boolean(
    sessionId && order?.stripeSessionId && order.stripeSessionId === sessionId
  );
  const canViewOrder = Boolean(order && (isOwner || hasMatchingSession));
  const isPaid = canViewOrder && order?.status === 'PAID';

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      {canViewOrder && order && order.status === 'PENDING' && (
        <CheckoutAutoRefresh orderId={order.id} sessionId={sessionId} />
      )}

      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center space-y-6">
        <div className="flex justify-center">
          {!canViewOrder ? (
            <div className="h-16 w-16 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
              <ShieldAlert className="h-9 w-9" />
            </div>
          ) : isPaid ? (
            <div className="h-16 w-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10" />
            </div>
          ) : (
            <div className="h-16 w-16 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="h-10 w-10 animate-pulse" />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
            <Cpu className="h-4 w-4" />
            <span>Academia Nexa IA</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {!canViewOrder
              ? 'Comprueba tu acceso'
              : isPaid
                ? '¡Matrícula confirmada con éxito!'
                : 'Confirmando tu pago con Stripe...'}
          </h1>
          <p className="text-sm text-slate-600">
            {!canViewOrder
              ? 'Inicia sesión con tu cuenta de alumno para ver el estado de tu pedido o entrar directamente al Aula Virtual.'
              : isPaid && order
                ? `Hemos activado tu acceso completo a "${order.course.title}" por ${formatEur(
                    order.amountCents
                  )} (IVA incluido).`
                : 'Tu pedido se está validando mediante webhook. Esta pantalla se actualizará automáticamente en unos segundos.'}
          </p>
        </div>

        {canViewOrder && order && (
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-left text-xs text-slate-600 space-y-1.5">
            {isOwner && (
              <p>
                <strong>Alumno:</strong> {order.user.name} ({order.user.email})
              </p>
            )}
            {!isOwner && (
              <p>
                <strong>Cuenta asociada:</strong> {maskEmail(order.user.email)}
              </p>
            )}
            <p>
              <strong>Referencia:</strong> {order.id}
            </p>
            <p className="flex items-center gap-1.5 text-emerald-700 font-medium pt-1">
              <Mail className="h-4 w-4" />
              Hemos enviado el recibo y el email de bienvenida a tu correo.
            </p>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href={session?.user ? '/campus' : '/login?callbackUrl=/campus'}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
          >
            <span>{session?.user ? 'Entrar al Aula Virtual' : 'Iniciar sesión en el Aula'}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/"
            className="px-5 py-3.5 rounded-xl font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  );
}
