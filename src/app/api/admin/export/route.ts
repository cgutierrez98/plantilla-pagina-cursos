import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') === 'orders' ? 'orders' : 'students';

  if (type === 'orders') {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: true, course: true },
    });

    const header = [
      'ID Pedido',
      'Fecha',
      'Alumno',
      'Email',
      'Curso',
      'Base Imponible (EUR)',
      'IVA (EUR)',
      'Total (EUR)',
      'Estado',
      'Stripe Session ID',
    ].join(';');

    const rows = orders.map((o) =>
      [
        o.id,
        (o.paidAt || o.createdAt).toLocaleDateString('es-ES'),
        o.user.name,
        o.user.email,
        o.course.title,
        (o.baseAmountCents / 100).toFixed(2).replace('.', ','),
        (o.vatAmountCents / 100).toFixed(2).replace('.', ','),
        (o.amountCents / 100).toFixed(2).replace('.', ','),
        o.status,
        o.stripeSessionId || '',
      ]
        .map(escapeCsvCell)
        .join(';')
    );

    const csv = `\uFEFF${header}\n${rows.join('\n')}`;
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="ventas-academia-nexa-ia.csv"',
      },
    });
  }

  const publishedCount = await prisma.module.count({ where: { published: true } });
  const enrollments = await prisma.enrollment.findMany({
    orderBy: { enrolledAt: 'desc' },
    include: {
      user: {
        include: {
          progress: { where: { completed: true } },
          certificates: true,
        },
      },
    },
  });

  const header = [
    'Nombre',
    'Email',
    'Fecha Matrícula',
    'Módulos Completados',
    'Progreso (%)',
    'Código Diploma',
  ].join(';');

  const rows = enrollments.map((e) => {
    const completed = e.user.progress.length;
    const pct = publishedCount > 0 ? Math.round((completed / publishedCount) * 100) : 0;
    const certCode = e.user.certificates[0]?.code || 'Pendiente';
    return [
      e.user.name,
      e.user.email,
      e.enrolledAt.toLocaleDateString('es-ES'),
      `${completed}/${publishedCount}`,
      `${pct}%`,
      certCode,
    ]
      .map(escapeCsvCell)
      .join(';');
  });

  const csv = `\uFEFF${header}\n${rows.join('\n')}`;
  return new NextResponse(csv, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="alumnos-academia-nexa-ia.csv"',
    },
  });
}

