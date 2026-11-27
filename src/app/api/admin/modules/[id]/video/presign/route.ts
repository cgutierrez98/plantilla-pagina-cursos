import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { getPresignedUploadUrl, MATERIALS_BUCKET } from '@/lib/s3';
import { validateVideoFile } from '@/lib/upload-validation';

const presignSchema = z.object({
  filename: z.string().trim().min(1),
  contentType: z.string().trim().min(1),
  size: z.number().int().positive(),
});

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;

  try {
    const mod = await prisma.module.findUnique({ where: { id } });
    if (!mod) {
      return NextResponse.json({ error: 'Módulo no encontrado' }, { status: 404 });
    }

    const body = await request.json();
    const parsed = presignSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Metadatos del vídeo inválidos' }, { status: 400 });
    }

    const validation = validateVideoFile({
      name: parsed.data.filename,
      type: parsed.data.contentType,
      size: parsed.data.size,
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const safeName = parsed.data.filename.replace(/[^a-zA-Z0-9._-]/g, '_');
    const videoKey = `videos/modulo-${String(mod.number).padStart(2, '0')}-${Date.now()}-${safeName}`;
    const uploadUrl = await getPresignedUploadUrl(
      MATERIALS_BUCKET,
      videoKey,
      parsed.data.contentType,
      900
    );

    return NextResponse.json({
      uploadUrl,
      videoKey,
      videoFilename: parsed.data.filename,
      expiresIn: 900,
    });
  } catch (err) {
    console.error('[AdminVideoPresign] Error:', err);
    return NextResponse.json({ error: 'No se pudo generar la URL de subida' }, { status: 500 });
  }
}
