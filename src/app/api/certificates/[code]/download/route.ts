import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { CERTIFICATES_BUCKET, getPresignedDownloadUrl } from '@/lib/s3';

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const { code } = await context.params;
  const certificate = await prisma.certificate.findUnique({ where: { code } });
  if (!certificate) {
    return NextResponse.json({ error: 'Diploma no encontrado' }, { status: 404 });
  }

  if (session.user.role !== 'ADMIN' && certificate.userId !== session.user.id) {
    return NextResponse.json({ error: 'Sin permiso para descargar este diploma' }, { status: 403 });
  }

  const url = await getPresignedDownloadUrl(CERTIFICATES_BUCKET, certificate.pdfKey, {
    expiresIn: 900,
    downloadFilename: `Diploma-Academia-Nexa-IA-${certificate.code}.pdf`,
    contentType: 'application/pdf',
  });

  return NextResponse.json({ url });
}

