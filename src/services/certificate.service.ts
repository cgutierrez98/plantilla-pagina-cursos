import crypto from 'node:crypto';
import type { Role } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { generateCertificatePdf } from '@/lib/pdf';
import { CERTIFICATES_BUCKET, getPresignedDownloadUrl, uploadObject } from '@/lib/s3';
import { sendDiplomaEmail } from '@/lib/mailer';

export class CertificateIssueError extends Error {
  status: number;
  remaining?: number;

  constructor(message: string, status: number, remaining?: number) {
    super(message);
    this.status = status;
    this.remaining = remaining;
  }
}

export async function issueOrRetrieveCertificate(params: {
  userId: string;
  userName: string;
  userEmail: string;
  userRole: Role;
  courseId?: string;
}) {
  const course = params.courseId
    ? await prisma.course.findUnique({ where: { id: params.courseId } })
    : await prisma.course.findFirst({
        where: { published: true },
        orderBy: { createdAt: 'asc' },
      });

  if (!course) {
    throw new CertificateIssueError('Curso no encontrado', 404);
  }

  if (params.userRole !== 'ADMIN') {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: params.userId,
          courseId: course.id,
        },
      },
    });
    if (!enrollment) {
      throw new CertificateIssueError(
        'Debes estar matriculado en el curso para obtener tu diploma',
        403
      );
    }
  }

  const publishedModules = await prisma.module.findMany({
    where: { courseId: course.id, published: true },
    select: { id: true },
  });

  const completedCount = await prisma.moduleProgress.count({
    where: {
      userId: params.userId,
      completed: true,
      moduleId: { in: publishedModules.map((m) => m.id) },
    },
  });

  if (publishedModules.length === 0 || completedCount < publishedModules.length) {
    const remaining = Math.max(0, publishedModules.length - completedCount);
    throw new CertificateIssueError(
      `Completa todos los módulos para generar tu diploma. Te faltan ${remaining} módulo(s).`,
      403,
      remaining
    );
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  let certificate = await prisma.certificate.findUnique({
    where: {
      userId_courseId: {
        userId: params.userId,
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
      studentName: params.userName,
      courseTitle: course.title,
      issuedAt,
      code,
      verifyUrl,
    });

    await uploadObject(CERTIFICATES_BUCKET, pdfKey, pdfBuffer, 'application/pdf');

    certificate = await prisma.certificate.create({
      data: {
        code,
        userId: params.userId,
        courseId: course.id,
        studentName: params.userName,
        courseTitle: course.title,
        pdfKey,
        issuedAt,
      },
    });

    await prisma.enrollment.updateMany({
      where: { userId: params.userId, courseId: course.id, completedAt: null },
      data: { completedAt: issuedAt },
    });

    await sendDiplomaEmail({
      recipientName: params.userName,
      recipientEmail: params.userEmail,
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

  return {
    certificate,
    downloadUrl,
    verifyUrl: `${appUrl}/verify/${certificate.code}`,
  };
}
