import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { MATERIALS_BUCKET, uploadObject } from '@/lib/s3';

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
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
    const title = String(formData.get('title') || '').trim();
    const description = String(formData.get('description') || '').trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Debes seleccionar un archivo PDF o recurso' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileKey = `pdfs/${Date.now()}-${safeName}`;

    await uploadObject(
      MATERIALS_BUCKET,
      fileKey,
      buffer,
      file.type || 'application/pdf'
    );

    const resource = await prisma.resource.create({
      data: {
        moduleId: mod.id,
        title: title || file.name.replace(/\.pdf$/i, ''),
        description: description || 'Material descargable del módulo.',
        filename: file.name,
        fileKey,
        sizeLabel: formatBytes(buffer.length),
        mimeType: file.type || 'application/pdf',
      },
    });

    return NextResponse.json({ resource }, { status: 201 });
  } catch (err) {
    console.error('[AdminResourceUpload] Error:', err);
    return NextResponse.json({ error: 'Error al subir el recurso a MinIO' }, { status: 500 });
  }
}

