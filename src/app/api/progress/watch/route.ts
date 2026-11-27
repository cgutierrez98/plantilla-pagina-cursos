import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { videoWatchSchema } from '@/schemas/course';
import { calculateProgressSummary } from '@/services/course.service';
import { computeNextWatchedSeconds, isVideoFullyWatched } from '@/services/video-progress.service';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = videoWatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos de reproducción inválidos' }, { status: 400 });
    }

    const mod = await prisma.module.findUnique({
      where: { id: parsed.data.moduleId },
    });

    if (!mod) {
      return NextResponse.json({ error: 'Módulo no encontrado' }, { status: 404 });
    }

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
    }

    const existing = await prisma.moduleProgress.findUnique({
      where: {
        userId_moduleId: {
          userId: session.user.id,
          moduleId: mod.id,
        },
      },
    });

    const durationSeconds = Math.ceil(parsed.data.duration);
    const elapsedWallSeconds = existing
      ? Math.max(1, (Date.now() - existing.updatedAt.getTime()) / 1000)
      : Math.max(5, parsed.data.currentTime);

    const nextWatchedSeconds = existing?.videoCompleted
      ? Math.max(existing.watchedSeconds, durationSeconds)
      : computeNextWatchedSeconds({
          previousWatched: existing?.watchedSeconds ?? 0,
          currentTime: parsed.data.currentTime,
          elapsedWallSeconds,
          durationSeconds,
        });

    const videoCompleted =
      Boolean(existing?.videoCompleted) ||
      isVideoFullyWatched({
        watchedSeconds: nextWatchedSeconds,
        durationSeconds,
        ended: parsed.data.ended,
      });

    const completed = Boolean(existing?.completed) || videoCompleted;

    const updated = await prisma.moduleProgress.upsert({
      where: {
        userId_moduleId: {
          userId: session.user.id,
          moduleId: mod.id,
        },
      },
      update: {
        watchedSeconds: nextWatchedSeconds,
        videoCompleted,
        completed,
        ...(completed && !existing?.completedAt ? { completedAt: new Date() } : {}),
      },
      create: {
        userId: session.user.id,
        moduleId: mod.id,
        watchedSeconds: nextWatchedSeconds,
        videoCompleted,
        completed,
        completedAt: completed ? new Date() : null,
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
      watchedSeconds: updated.watchedSeconds,
      videoCompleted: updated.videoCompleted,
      completed: updated.completed,
      completedModuleIds: completedRows.map((r) => r.moduleId),
      ...summary,
    });
  } catch (err) {
    console.error('[ProgressWatch] Error:', err);
    return NextResponse.json(
      { error: 'Error al registrar el progreso del vídeo' },
      { status: 500 }
    );
  }
}
