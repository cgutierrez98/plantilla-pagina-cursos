import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

const updateModuleSchema = z.object({
  title: z.string().trim().min(3).optional(),
  duration: z.string().trim().min(3).optional(),
  summary: z.string().trim().min(5).optional(),
  description: z.string().trim().min(10).optional(),
  keyTakeaways: z.array(z.string().trim().min(1)).optional(),
  exerciseTitle: z.string().trim().min(3).optional(),
  exerciseInstructions: z.string().trim().min(5).optional(),
  toolBadge: z.string().trim().optional(),
  published: z.boolean().optional(),
});

function parseDurationSeconds(duration: string): number {
  const parts = duration.split(':').map((n) => Number.parseInt(n, 10));
  if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
    return parts[0] * 60 + parts[1];
  }
  return 1500;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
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

