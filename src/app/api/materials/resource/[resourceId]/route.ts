import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { getPresignedDownloadUrl, MATERIALS_BUCKET } from '@/lib/s3';

export async function GET(
  _request: Request,
  context: { params: Promise<{ resourceId: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 });
  }

  const { resourceId } = await context.params;
  const resource = await prisma.resource.findUnique({
    where: { id: resourceId },
    include: { module: true },
  });

  if (!resource) {
    return NextResponse.json({ error: 'Recurso no encontrado' }, { status: 404 });
  }

  if (session.user.role !== 'ADMIN') {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: resource.module.courseId,
        },
      },
    });
    if (!enrollment) {
      return NextResponse.json(
        { error: 'Debes haber comprado el curso para descargar este material' },
        { status: 403 }
      );
    }
  }

  const url = await getPresignedDownloadUrl(MATERIALS_BUCKET, resource.fileKey, {
    expiresIn: 900,
    downloadFilename: resource.filename,
    contentType: resource.mimeType,
  });

  return NextResponse.json({
    url,
    filename: resource.filename,
    expiresIn: 900,
  });
}

