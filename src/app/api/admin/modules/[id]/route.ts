import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { deleteObject, MATERIALS_BUCKET } from '@/lib/s3';
import { updateModuleSchema } from '@/schemas/course';
import { parseDurationSeconds } from '@/services/course.service';

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = updateModuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Datos inválidos' },
        { status: 400 }
      );
    }

    const existing = await prisma.module.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Módulo no encontrado' }, { status: 404 });
    }

    const updated = await prisma.module.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.duration
          ? { durationSeconds: parseDurationSeconds(parsed.data.duration) }
          : {}),
      },
      include: { resources: { orderBy: { createdAt: 'asc' } } },
    });

    if (parsed.data.videoKey && existing.videoKey && existing.videoKey !== parsed.data.videoKey) {
      const stillReferenced = await prisma.module.count({
        where: { videoKey: existing.videoKey },
      });
      if (stillReferenced === 0) {
        await deleteObject(MATERIALS_BUCKET, existing.videoKey).catch(() => {});
      }
    }

    return NextResponse.json({ module: updated });
  } catch (err) {
    console.error('[AdminModules PATCH] Error:', err);
    return NextResponse.json({ error: 'No se pudo actualizar el módulo' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    const mod = await prisma.module.findUnique({
      where: { id },
      include: { resources: true },
    });
    if (!mod) {
      return NextResponse.json({ error: 'Módulo no encontrado' }, { status: 404 });
    }

    await prisma.module.delete({ where: { id } });

    if (mod.videoKey) {
      const stillReferenced = await prisma.module.count({
        where: { videoKey: mod.videoKey },
      });
      if (stillReferenced === 0) {
        await deleteObject(MATERIALS_BUCKET, mod.videoKey).catch(() => {});
      }
    }

    for (const res of mod.resources) {
      await deleteObject(MATERIALS_BUCKET, res.fileKey).catch(() => {});
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('[AdminModules DELETE] Error:', err);
    return NextResponse.json({ error: 'No se pudo eliminar el módulo' }, { status: 500 });
  }
}
