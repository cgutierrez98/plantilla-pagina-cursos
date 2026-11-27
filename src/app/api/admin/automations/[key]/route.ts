import { NextResponse } from 'next/server';
import { EmailType } from '@prisma/client';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';

const schema = z.object({
  enabled: z.boolean().optional(),
  subject: z.string().trim().min(3).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ key: string }> }
) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { key } = await context.params;
  if (!Object.values(EmailType).includes(key as EmailType)) {
    return NextResponse.json({ error: 'Tipo de automatización inválido' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }

    const updated = await prisma.automationSetting.update({
      where: { key: key as EmailType },
      data: parsed.data,
    });

    return NextResponse.json({ automation: updated });
  } catch (err) {
    console.error('[AdminAutomations] Error:', err);
    return NextResponse.json({ error: 'No se pudo actualizar la automatización' }, { status: 500 });
  }
}

