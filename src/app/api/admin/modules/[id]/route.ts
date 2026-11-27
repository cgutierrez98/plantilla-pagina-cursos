import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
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
    await prisma.module.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('[AdminModules DELETE] Error:', err);
    return NextResponse.json({ error: 'No se pudo eliminar el módulo' }, { status: 500 });
  }
}
