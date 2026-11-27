import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import {
  AdminClient,
  type AdminAutomationDTO,
  type AdminContactDTO,
  type AdminEmailLogDTO,
  type AdminModuleDTO,
  type AdminOrderDTO,
  type AdminStudentDTO,
} from '@/components/AdminClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login?callbackUrl=/admin');
  }
  if (session.user.role !== 'ADMIN') {
    redirect('/campus');
  }

  const [dbModules, enrollments, dbOrders, dbAutomations, dbEmailLogs, dbContacts] =
    await Promise.all([
      prisma.module.findMany({
        orderBy: { number: 'asc' },
        include: { resources: { orderBy: { createdAt: 'asc' } } },
      }),
      prisma.enrollment.findMany({
        orderBy: { enrolledAt: 'desc' },
        include: {
          user: {
            include: {
              progress: { where: { completed: true } },
              certificates: true,
            },
          },
        },
      }),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      }),
      prisma.automationSetting.findMany({
        orderBy: { key: 'asc' },
      }),
      prisma.emailLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.contactMessage.findMany({
        orderBy: { createdAt: 'desc' },
      }),
    ]);

  const publishedIds = new Set(dbModules.filter((m) => m.published).map((m) => m.id));
  const totalPublished = publishedIds.size;

  const initialModules: AdminModuleDTO[] = dbModules.map((m) => ({
    id: m.id,
    number: m.number,
    title: m.title,
    duration: m.duration,
    summary: m.summary,
    description: m.description,
    keyTakeaways: m.keyTakeaways,
    exerciseTitle: m.exerciseTitle,
    exerciseInstructions: m.exerciseInstructions,
    toolBadge: m.toolBadge,
    published: m.published,
    videoFilename: m.videoFilename,
    resources: m.resources.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      filename: r.filename,
      sizeLabel: r.sizeLabel,
    })),
  }));

  const students: AdminStudentDTO[] = enrollments.map((e) => {
    const completedCount = e.user.progress.filter((p) => publishedIds.has(p.moduleId)).length;
    const progressPercent =
      totalPublished > 0 ? Math.round((completedCount / totalPublished) * 100) : 0;
    return {
      id: e.user.id,
      name: e.user.name,
      email: e.user.email,
      enrolledAt: e.enrolledAt.toLocaleDateString('es-ES'),
      completedCount,
      totalPublished,
      progressPercent,
      certificateCode: e.user.certificates[0]?.code ?? null,
    };
  });

  const orders: AdminOrderDTO[] = dbOrders.map((o) => ({
    id: o.id,
    createdAt: (o.paidAt || o.createdAt).toLocaleDateString('es-ES'),
    studentName: o.user.name,
    studentEmail: o.user.email,
    amountCents: o.amountCents,
    baseAmountCents: o.baseAmountCents,
    vatAmountCents: o.vatAmountCents,
    status: o.status,
    stripeSessionId: o.stripeSessionId,
  }));

  const initialAutomations: AdminAutomationDTO[] = dbAutomations.map((a) => ({
    key: a.key,
    name: a.name,
    trigger: a.trigger,
    subject: a.subject,
    enabled: a.enabled,
  }));

  const emailLogs: AdminEmailLogDTO[] = dbEmailLogs.map((l) => ({
    id: l.id,
    createdAt: l.createdAt.toLocaleString('es-ES'),
    recipientName: l.recipientName,
    recipientEmail: l.recipientEmail,
    type: l.type,
    subject: l.subject,
    status: l.status,
  }));

  const initialContacts: AdminContactDTO[] = dbContacts.map((c) => ({
    id: c.id,
    createdAt: c.createdAt.toLocaleString('es-ES'),
    name: c.name,
    email: c.email,
    message: c.message,
    read: c.read,
  }));

  return (
    <AdminClient
      adminUser={{
        name: session.user.name || 'Administrador',
        email: session.user.email || '',
      }}
      mailpitUrl={process.env.NEXT_PUBLIC_MAILPIT_URL || 'http://localhost:8025'}
      initialModules={initialModules}
      students={students}
      orders={orders}
      initialAutomations={initialAutomations}
      emailLogs={emailLogs}
      initialContacts={initialContacts}
    />
  );
}

