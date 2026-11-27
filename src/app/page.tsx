import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { PublicLandingClient, type PublicModuleDTO } from '@/components/PublicLandingClient';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const session = await auth();

  const course = await prisma.course.findFirst({
    where: { published: true },
    orderBy: { createdAt: 'asc' },
    include: {
      modules: {
        where: { published: true },
        orderBy: { number: 'asc' },
        include: { _count: { select: { resources: true } } },
      },
    },
  });

  const hasEnrollment =
    Boolean(session?.user?.id && course) &&
    Boolean(
      await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: session!.user.id,
            courseId: course!.id,
          },
        },
      })
    );

  const modules: PublicModuleDTO[] = (course?.modules || []).map((m) => ({
    id: m.id,
    number: m.number,
    title: m.title,
    duration: m.duration,
    summary: m.summary,
    description: m.description,
    keyTakeaways: m.keyTakeaways,
    exerciseTitle: m.exerciseTitle,
    toolBadge: m.toolBadge,
    resourcesCount: m._count.resources,
  }));

  return (
    <PublicLandingClient
      modules={modules}
      sessionUser={
        session?.user
          ? {
              name: session.user.name,
              email: session.user.email,
              role: session.user.role,
            }
          : null
      }
      hasEnrollment={hasEnrollment}
    />
  );
}

