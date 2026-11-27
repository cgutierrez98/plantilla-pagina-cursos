import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { progressSchema } from '@/schemas/course';
import { calculateProgressSummary } from '@/services/course.service';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de progreso inválidos' }, { status: 400 });
    }

    const mod = await prisma.module.findUnique({
      where: { id: parsed.data.moduleId },
    });

    if (!mod) {
      return NextResponse.json({ error: 'Módulo no encontrado' }, { status: 404 });
    }

    const existingProgress = await prisma.moduleProgress.findUnique({
      where: {
        userId_moduleId: {
          userId: session.user.id,
          moduleId: mod.id,
        },
      },
    });

    if (session.user.role !== 'ADMIN') {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: session.user.id,
            courseId: mod.courseId,
          },
        },
      });
      if (!enrollment) {
        return NextResponse.json({ error: 'No estás matriculado en este curso' }, { status: 403 });
      }

      if (mod.videoKey && parsed.data.completed && !existingProgress?.videoCompleted) {
        return NextResponse.json(
          {
            error:
              'Debes completar el vídeo sin adelantarlo antes de marcar este módulo como completado.',
          },
          { status: 403 }
        );
      }
    }

    await prisma.moduleProgress.upsert({
      where: {
        userId_moduleId: {
          userId: session.user.id,
          moduleId: mod.id,
        },
      },
      update: {
        completed: parsed.data.completed,
        completedAt: parsed.data.completed ? new Date() : null,
      },
      create: {
        userId: session.user.id,
        moduleId: mod.id,
        completed: parsed.data.completed,
        completedAt: parsed.data.completed ? new Date() : null,
      },
    });

    const publishedModules = await prisma.module.findMany({
      where: { courseId: mod.courseId, published: true },
      select: { id: true },
    });

    const completedRows = await prisma.moduleProgress.findMany({
      where: {
        userId: session.user.id,
        completed: true,
        moduleId: { in: publishedModules.map((m) => m.id) },
      },
      select: { moduleId: true },
    });

    const summary = calculateProgressSummary(completedRows.length, publishedModules.length);

    return NextResponse.json({
      completedModuleIds: completedRows.map((r) => r.moduleId),
      ...summary,
    });
  } catch (err) {
    console.error('[Progress] Error:', err);
    return NextResponse.json({ error: 'Error al guardar tu progreso' }, { status: 500 });
  }
}
