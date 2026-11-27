import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { PublicLandingClient, type PublicModuleDTO } from '@/components/PublicLandingClient';
import { formatEur } from '@/lib/course-content';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = await prisma.course.findFirst({
    where: { slug, published: true },
    select: { title: true, subtitle: true },
  });

  if (!course) {
    return { title: 'Curso no encontrado' };
  }

  return {
    title: course.title,
    description: course.subtitle,
    openGraph: {
      title: course.title,
      description: course.subtitle,
    },
  };
}

export default async function CourseLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();

  const course = await prisma.course.findFirst({
    where: { slug, published: true },
    include: {
      modules: {
        where: { published: true },
        orderBy: { number: 'asc' },
        include: { _count: { select: { resources: true } } },
      },
    },
  });

  if (!course) {
    notFound();
  }

  const hasEnrollment =
    Boolean(session?.user?.id) &&
    Boolean(
      await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: session!.user.id,
            courseId: course.id,
          },
        },
      })
    );

  const modules: PublicModuleDTO[] = course.modules.map((m) => ({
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
      course={{
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle,
        priceFormatted: formatEur(course.priceCents),
      }}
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
