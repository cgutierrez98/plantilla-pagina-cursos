import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { createModuleSchema } from '@/schemas/course';
import { parseDurationSeconds } from '@/services/course.service';

export async function GET() {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const modules = await prisma.module.findMany({
    orderBy: { number: 'asc' },
    include: { resources: { orderBy: { createdAt: 'asc' } } },
  });

  return NextResponse.json({ modules });
}

export async function POST(request: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createModuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Datos inválidos' },
        { status: 400 }
      );
    }

    const course = await prisma.course.findFirst({ orderBy: { createdAt: 'asc' } });
    if (!course) {
      return NextResponse.json({ error: 'No existe ningún curso configurado' }, { status: 404 });
    }

    const maxMod = await prisma.module.aggregate({
      where: { courseId: course.id },
      _max: { number: true },
    });

    const nextNumber = (maxMod._max.number || 0) + 1;

    const created = await prisma.module.create({
      data: {
        courseId: course.id,
        number: nextNumber,
        title: parsed.data.title,
        duration: parsed.data.duration,
        durationSeconds: parseDurationSeconds(parsed.data.duration),
        summary: parsed.data.summary,
        description: parsed.data.description,
        keyTakeaways:
          parsed.data.keyTakeaways.length > 0
            ? parsed.data.keyTakeaways
            : ['Aplicación práctica paso a paso en casos reales.'],
        exerciseTitle: parsed.data.exerciseTitle,
        exerciseInstructions: parsed.data.exerciseInstructions,
        toolBadge: parsed.data.toolBadge || 'IA Aplicada',
        published: parsed.data.published ?? true,
      },
      include: { resources: true },
    });

    return NextResponse.json({ module: created }, { status: 201 });
  } catch (err) {
    console.error('[AdminModules POST] Error:', err);
    return NextResponse.json({ error: 'No se pudo crear el módulo' }, { status: 500 });
  }
}
