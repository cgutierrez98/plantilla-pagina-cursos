import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

const schema = z.object({
  read: z.boolean(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }

    const updated = await prisma.contactMessage.update({
      where: { id },
      data: { read: parsed.data.read },
    });

    return NextResponse.json({ message: updated });
  } catch (err) {
    console.error('[AdminContact] Error:', err);
    return NextResponse.json({ error: 'No se pudo actualizar el mensaje' }, { status: 500 });
  }
}

