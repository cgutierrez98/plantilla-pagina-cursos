import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { ProfileClient } from '@/components/ProfileClient';

export const dynamic = 'force-dynamic';

export default async function CampusProfilePage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login?callbackUrl=/campus/perfil');
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { name: true, email: true, role: true },
  });

  if (!user) {
    redirect('/login');
  }

  return <ProfileClient initialName={user.name} email={user.email} role={user.role} />;
}
