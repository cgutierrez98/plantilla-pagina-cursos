import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { deleteObject, MATERIALS_BUCKET, uploadObject } from '@/lib/s3';
import { validateVideoFile } from '@/lib/upload-validation';

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;

  try {
    const mod = await prisma.module.findUnique({ where: { id } });
    if (!mod) {
      return NextResponse.json({ error: 'Módulo no encontrado' }, { status: 404 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Adjunta un archivo de vídeo válido' }, { status: 400 });
    }

    const validation = validateVideoFile({
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const videoKey = `videos/modulo-${String(mod.number).padStart(2, '0')}-${Date.now()}-${safeName}`;

    await uploadObject(MATERIALS_BUCKET, videoKey, buffer, file.type || 'video/mp4');

    const previousVideoKey = mod.videoKey;

    const updated = await prisma.module.update({
      where: { id },
      data: {
        videoKey,
        videoFilename: file.name,
      },
      include: { resources: { orderBy: { createdAt: 'asc' } } },
    });

    if (previousVideoKey && previousVideoKey !== videoKey) {
      const stillReferenced = await prisma.module.count({
        where: { videoKey: previousVideoKey },
      });
      if (stillReferenced === 0) {
        await deleteObject(MATERIALS_BUCKET, previousVideoKey).catch(() => {});
      }
    }

    return NextResponse.json({ module: updated });
  } catch (err) {
    console.error('[AdminVideoUpload] Error:', err);
    return NextResponse.json({ error: 'Error al subir el vídeo a MinIO' }, { status: 500 });
  }
}
