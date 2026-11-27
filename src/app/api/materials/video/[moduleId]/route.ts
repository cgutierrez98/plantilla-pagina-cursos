import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { getPresignedDownloadUrl, MATERIALS_BUCKET } from '@/lib/s3';

export async function GET(
  _request: Request,
  context: { params: Promise<{ moduleId: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 });
  }

  const { moduleId } = await context.params;
  const courseModule = await prisma.module.findUnique({
    where: { id: moduleId },
  });

  if (!courseModule || !courseModule.videoKey) {
    return NextResponse.json({ error: 'Vídeo no encontrado para este módulo' }, { status: 404 });
  }

  if (session.user.role !== 'ADMIN') {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: session.user.id,
          courseId: courseModule.courseId,
        },
      },
    });
    if (!enrollment) {
      return NextResponse.json(
        { error: 'Debes haber comprado el curso para reproducir este vídeo' },
        { status: 403 }
      );
    }
  }

  const url = await getPresignedDownloadUrl(MATERIALS_BUCKET, courseModule.videoKey, {
    expiresIn: 900,
    contentType: 'video/mp4',
  });

  return NextResponse.json({
    url,
    filename: courseModule.videoFilename || `modulo-${courseModule.number}.mp4`,
    expiresIn: 900,
  });
}

