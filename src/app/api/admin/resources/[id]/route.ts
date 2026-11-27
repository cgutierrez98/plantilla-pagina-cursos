import { NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/admin-guard';
import { prisma } from '@/lib/prisma';
import { deleteObject, MATERIALS_BUCKET } from '@/lib/s3';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  try {
    const resource = await prisma.resource.findUnique({ where: { id } });
    if (!resource) {
      return NextResponse.json({ error: 'Recurso no encontrado' }, { status: 404 });
    }

    await deleteObject(MATERIALS_BUCKET, resource.fileKey).catch(() => {});
    await prisma.resource.delete({ where: { id } });

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error('[AdminResourceDelete] Error:', err);
    return NextResponse.json({ error: 'No se pudo eliminar el recurso' }, { status: 500 });
  }
}

