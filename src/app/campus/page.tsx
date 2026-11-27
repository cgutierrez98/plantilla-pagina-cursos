import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Lock, ArrowRight, Cpu } from 'lucide-react';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import {
  CampusClient,
  type CampusCertificateDTO,
  type CampusModuleDTO,
  type CampusModuleProgressDTO,
} from '@/components/CampusClient';

export const dynamic = 'force-dynamic';

export default async function CampusPage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login?callbackUrl=/campus');
  }

  const course = await prisma.course.findFirst({
    where: { published: true },
    orderBy: { createdAt: 'asc' },
    include: {
      modules: {
        where: { published: true },
        orderBy: { number: 'asc' },
        include: {
          resources: {
            orderBy: { createdAt: 'asc' },
          },
        },
      },
    },
  });

  if (!course) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <p className="text-slate-600">El curso no está disponible actualmente.</p>
      </div>
    );
  }

  const enrollments = await prisma.enrollment.findMany({
    where: { userId: session.user.id },
    include: { course: { select: { slug: true, title: true } } },
  });

  const enrollment = enrollments.find((e) => e.courseId === course.id);

  if (!enrollment && session.user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center space-y-5">
          <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Lock className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600">
              <Cpu className="h-4 w-4" />
              <span>Academia Nexa IA</span>
            </div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Aún no estás matriculado en el curso
            </h1>
            <p className="text-sm text-slate-600">
              Completa el pago único de 29,99 € (IVA incluido) para desbloquear inmediatamente los 8
              módulos HD, los 16 manuales PDF y el Diploma oficial.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <Link
              href={`/checkout?course=${course.slug}`}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700"
            >
              <span>Matricularme ahora (29,99 €)</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/" className="text-xs font-semibold text-slate-500 hover:text-slate-700">
              Volver a la página principal
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const progressRows = await prisma.moduleProgress.findMany({
    where: {
      userId: session.user.id,
      moduleId: { in: course.modules.map((m) => m.id) },
    },
    select: {
      moduleId: true,
      watchedSeconds: true,
      videoCompleted: true,
      completed: true,
    },
  });

  const initialProgressMap: Record<string, CampusModuleProgressDTO> = {};
  for (const row of progressRows) {
    initialProgressMap[row.moduleId] = {
      watchedSeconds: row.watchedSeconds,
      videoCompleted: row.videoCompleted,
      completed: row.completed,
    };
  }

  const certificateRecord = await prisma.certificate.findUnique({
    where: {
      userId_courseId: {
        userId: session.user.id,
        courseId: course.id,
      },
    },
  });

  const modules: CampusModuleDTO[] = course.modules.map((m) => ({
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
    accentTheme: m.accentTheme,
    hasVideo: Boolean(m.videoKey),
    resources: m.resources.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      filename: r.filename,
      sizeLabel: r.sizeLabel,
    })),
  }));

  const initialCertificate: CampusCertificateDTO | null = certificateRecord
    ? {
        code: certificateRecord.code,
        issuedAt: certificateRecord.issuedAt.toISOString(),
        studentName: certificateRecord.studentName,
      }
    : null;

  return (
    <CampusClient
      user={{
        name: session.user.name || 'Alumno',
        email: session.user.email || '',
        role: session.user.role,
      }}
      courseId={course.id}
      courseTitle={course.title}
      enrolledCourses={enrollments.map((e) => e.course)}
      modules={modules}
      initialCompletedModuleIds={progressRows.filter((p) => p.completed).map((p) => p.moduleId)}
      initialProgressMap={initialProgressMap}
      initialCertificate={initialCertificate}
    />
  );
}
