import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { CertificateIssueError, issueOrRetrieveCertificate } from '@/services/certificate.service';

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: 'Debes iniciar sesión' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const courseId =
      typeof body?.courseId === 'string' && body.courseId.trim() ? body.courseId.trim() : undefined;

    const user = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    const result = await issueOrRetrieveCertificate({
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      userRole: user.role,
      courseId,
    });

    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof CertificateIssueError) {
      return NextResponse.json(
        {
          error: err.message,
          ...(err.remaining !== undefined ? { remaining: err.remaining } : {}),
        },
        { status: err.status }
      );
    }
    console.error('[CertificateGenerate] Error:', err);
    return NextResponse.json({ error: 'No se pudo generar el diploma PDF' }, { status: 500 });
  }
}
