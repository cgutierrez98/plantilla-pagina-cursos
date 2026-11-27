import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { generateCertificatePdf } from '@/lib/pdf';
import { CERTIFICATES_BUCKET, getPresignedDownloadUrl, uploadObject } from '@/lib/s3';
import { sendDiplomaEmail } from '@/lib/mailer';

export async function POST() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const course = await prisma.course.findFirst({
      where: { published: true },
      orderBy: { createdAt: 'asc' },
    });
    if (!course) {
      return NextResponse.json({ error: 'Curso no encontrado' }, { status: 404 });
    }

    if (user.role !== 'ADMIN') {
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: user.id,
            courseId: course.id,
          },
        },
      });
      if (!enrollment) {
        return NextResponse.json(
          { error: 'Debes estar matriculado en el curso para obtener tu diploma' },
          { status: 403 }
        );
      }
    }

    const publishedModules = await prisma.module.findMany({
      where: { courseId: course.id, published: true },
      select: { id: true },
    });

    const completedCount = await prisma.moduleProgress.count({
      where: {
        userId: user.id,
        completed: true,
        moduleId: { in: publishedModules.map((m) => m.id) },
      },
    });

    if (publishedModules.length === 0 || completedCount < publishedModules.length) {
      const remaining = Math.max(0, publishedModules.length - completedCount);
      return NextResponse.json(
        {
          error: `Completa todos los módulos para generar tu diploma. Te faltan ${remaining} módulo(s).`,
          remaining,
        },
        { status: 403 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    let certificate = await prisma.certificate.findUnique({
      where: {
        userId_courseId: {
          userId: user.id,
          courseId: course.id,
        },
      },
    });

    if (!certificate) {
      const code = crypto.randomUUID();
      const pdfKey = `${code}.pdf`;
      const issuedAt = new Date();
      const verifyUrl = `${appUrl}/verify/${code}`;

      const pdfBuffer = await generateCertificatePdf({
        studentName: user.name,
        courseTitle: course.title,
        issuedAt,
        code,
        verifyUrl,
      });

      await uploadObject(CERTIFICATES_BUCKET, pdfKey, pdfBuffer, 'application/pdf');

      certificate = await prisma.certificate.create({
        data: {
          code,
          userId: user.id,
          courseId: course.id,
          studentName: user.name,
          courseTitle: course.title,
          pdfKey,
          issuedAt,
        },
      });

      await prisma.enrollment.updateMany({
        where: { userId: user.id, courseId: course.id, completedAt: null },
        data: { completedAt: issuedAt },
      });

      await sendDiplomaEmail({
        recipientName: user.name,
        recipientEmail: user.email,
        courseTitle: course.title,
        certificateCode: code,
        verifyUrl,
        pdfBuffer,
      });
    }

    const downloadUrl = await getPresignedDownloadUrl(CERTIFICATES_BUCKET, certificate.pdfKey, {
      expiresIn: 900,
      downloadFilename: `Diploma-Academia-Nexa-IA-${certificate.code}.pdf`,
      contentType: 'application/pdf',
    });

    return NextResponse.json({
      certificate,
      downloadUrl,
      verifyUrl: `${appUrl}/verify/${certificate.code}`,
    });
  } catch (err) {
    console.error('[CertificateGenerate] Error:', err);
    return NextResponse.json({ error: 'No se pudo generar el diploma PDF' }, { status: 500 });
  }
}

