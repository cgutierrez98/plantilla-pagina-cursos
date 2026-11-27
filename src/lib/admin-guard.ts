import { NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function requireAdminSession() {
  const session = await auth();
  if (!session?.user) {
    return {
      session: null,
      errorResponse: NextResponse.json({ error: 'No autenticado' }, { status: 401 }),
    };
  }
  if (session.user.role !== 'ADMIN') {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Acceso restringido a administradores' },
        { status: 403 }
      ),
    };
  }
  return { session, errorResponse: null };
}
