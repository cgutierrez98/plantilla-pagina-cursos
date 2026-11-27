import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Cpu, ShieldCheck } from 'lucide-react';
import { COURSE_CONFIG, LEGAL_PAGES, type LegalSlug } from '@/lib/course-content';

export async function generateStaticParams() {
  return Object.keys(LEGAL_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug as LegalSlug];
  if (!page) return { title: 'Documento legal' };
  return {
    title: `${page.title} | ${COURSE_CONFIG.brandName}`,
  };
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = LEGAL_PAGES[slug as LegalSlug];

  if (!page) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between gap-4 mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Volver a Academia Nexa IA
          </Link>
          <div className="inline-flex items-center gap-2 text-xs text-slate-500">
            <Cpu className="h-4 w-4 text-indigo-600" />
            <span>{COURSE_CONFIG.brandName}</span>
          </div>
        </div>

        <article className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-6">
          <div className="border-b border-slate-100 pb-5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mb-3">
              <ShieldCheck className="h-3.5 w-3.5" />
              Información legal y cumplimiento RGPD
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{page.title}</h1>
            <p className="text-xs text-slate-500 mt-1">{page.updatedAt}</p>
          </div>

          <div className="space-y-6">
            {page.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">{section.heading}</h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}

