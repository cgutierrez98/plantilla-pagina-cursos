'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  FileText,
  GraduationCap,
  Infinity as InfinityIcon,
  Layers,
  Lock,
  Mail,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
  Video,
} from 'lucide-react';
import { AI_TOOLS_STACK, COURSE_BENEFITS, COURSE_CONFIG, COURSE_FAQS } from '@/lib/course-content';

export interface PublicModuleDTO {
  id: string;
  number: number;
  title: string;
  duration: string;
  summary: string;
  description: string;
  keyTakeaways: string[];
  exerciseTitle: string;
  toolBadge: string;
  resourcesCount: number;
}

interface PublicLandingClientProps {
  modules: PublicModuleDTO[];
  course?: {
    slug: string;
    title: string;
    subtitle: string;
    priceFormatted: string;
  };
  sessionUser: {
    name?: string | null;
    email?: string | null;
    role?: string;
  } | null;
  hasEnrollment: boolean;
}

export function PublicLandingClient({
  modules,
  course,
  sessionUser,
  hasEnrollment,
}: PublicLandingClientProps) {
  const activeCourseTitle = course?.title || COURSE_CONFIG.courseTitle;
  const activeSubtitle = course?.subtitle || COURSE_CONFIG.subtitle;
  const activePriceFormatted = course?.priceFormatted || COURSE_CONFIG.priceFormatted;
  const checkoutHref = course?.slug
    ? `/checkout?course=${encodeURIComponent(course.slug)}`
    : '/checkout';
  const campusHref = course?.slug ? `/campus/${encodeURIComponent(course.slug)}` : '/campus';
  const [openModuleId, setOpenModuleId] = useState<string | null>(modules[0]?.id ?? null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const renderBenefitIcon = (name: (typeof COURSE_BENEFITS)[number]['iconName']) => {
    switch (name) {
      case 'video':
        return <Video className="h-5 w-5 text-indigo-600" />;
      case 'file':
        return <FileText className="h-5 w-5 text-indigo-600" />;
      case 'target':
        return <Target className="h-5 w-5 text-indigo-600" />;
      case 'infinity':
        return <InfinityIcon className="h-5 w-5 text-indigo-600" />;
      case 'award':
        return <Award className="h-5 w-5 text-emerald-600" />;
      case 'shield':
        return <ShieldCheck className="h-5 w-5 text-emerald-600" />;
    }
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');

    if (!contactName.trim() || !contactEmail.trim() || contactMessage.trim().length < 10) {
      setContactError(
        'Completa tu nombre, un correo válido y tu consulta (al menos 10 caracteres).'
      );
      return;
    }

    setContactLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          message: contactMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setContactError(data.error || 'No se pudo enviar tu consulta.');
        return;
      }
      setContactSent(true);
      setContactName('');
      setContactEmail('');
      setContactMessage('');
    } catch {
      setContactError('Error de conexión al enviar tu consulta.');
    } finally {
      setContactLoading(false);
    }
  };

  const openCookieSettings = () => {
    window.dispatchEvent(new CustomEvent('open-cookie-settings'));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header Sticky */}
      <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <p className="font-bold text-slate-900 leading-tight">{COURSE_CONFIG.brandName}</p>
              <p className="text-xs text-slate-500 hidden sm:block">{COURSE_CONFIG.brandTagline}</p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#herramientas" className="hover:text-indigo-600 transition-colors">
              Stack IA
            </a>
            <a href="#incluye" className="hover:text-indigo-600 transition-colors">
              Qué incluye
            </a>
            <a href="#temario" className="hover:text-indigo-600 transition-colors">
              Temario
            </a>
            <a href="#faq" className="hover:text-indigo-600 transition-colors">
              FAQ
            </a>
            <a href="#contacto" className="hover:text-indigo-600 transition-colors">
              Contacto
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {sessionUser?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-amber-800 bg-amber-100 hover:bg-amber-200 transition-colors"
              >
                Panel Admin
              </Link>
            )}
            <Link
              href={sessionUser ? '/campus' : '/login'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              <GraduationCap className="h-4 w-4 text-indigo-600" />
              <span>{sessionUser ? 'Aula Virtual' : 'Acceso Alumnos'}</span>
            </Link>
            {!hasEnrollment && (
              <Link
                href={checkoutHref}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-all"
              >
                <span>Comprar ({activePriceFormatted})</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50 to-slate-50 pt-12 pb-16 sm:pt-16 sm:pb-24">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs sm:text-sm font-medium">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <span>Para {COURSE_CONFIG.targetAudience.toLowerCase()}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
              {activeCourseTitle}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              {activeSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-700">
              <div className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                <span className="font-semibold">{COURSE_CONFIG.rating}</span>
                <span className="text-slate-500">valoración media</span>
              </div>
              <span className="text-slate-300">•</span>
              <div className="inline-flex items-center gap-1.5">
                <Users className="h-4 w-4 text-indigo-600" />
                <span className="font-semibold">{COURSE_CONFIG.studentBadgeCount}</span>
              </div>
              <span className="text-slate-300">•</span>
              <div className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-emerald-600" />
                <span>{COURSE_CONFIG.totalDurationLabel}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              {hasEnrollment ? (
                <Link
                  href={campusHref}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-base font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/25 transition-all"
                >
                  <span>Entrar a mi Aula Virtual</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  href={checkoutHref}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-base font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-600/25 transition-all"
                >
                  <span>Comprar Curso ({activePriceFormatted})</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <a
                href="#temario"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-base font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all"
              >
                <span>Ver los {modules.length} módulos</span>
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" />
                Pago único · IVA incluido
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" />
                Acceso inmediato al Aula Virtual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-4 w-4 text-emerald-600" />
                Diploma PDF verificable
              </span>
            </div>
          </div>

          {/* Tarjeta visual del curso */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/70 p-3 sm:p-4">
              <div className="relative rounded-xl overflow-hidden bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 aspect-[4/3] flex flex-col justify-between p-5 text-white">
                <svg
                  className="absolute inset-0 w-full h-full opacity-75 pointer-events-none"
                  viewBox="0 0 400 300"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <radialGradient id="aiGlow" cx="55%" cy="42%" r="58%">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity="0.45" />
                      <stop offset="55%" stopColor="#10b981" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <rect width="400" height="300" fill="url(#aiGlow)" />
                  <g stroke="#6366f1" strokeOpacity="0.45" strokeWidth="1.2">
                    <line x1="65" y1="80" x2="155" y2="55" />
                    <line x1="65" y1="80" x2="155" y2="145" />
                    <line x1="65" y1="210" x2="155" y2="145" />
                    <line x1="65" y1="210" x2="155" y2="235" />
                    <line x1="155" y1="55" x2="255" y2="95" />
                    <line x1="155" y1="145" x2="255" y2="95" />
                    <line x1="155" y1="145" x2="255" y2="195" />
                    <line x1="155" y1="235" x2="255" y2="195" />
                    <line x1="255" y1="95" x2="340" y2="145" />
                    <line x1="255" y1="195" x2="340" y2="145" />
                  </g>
                  <g fill="#a5b4fc">
                    <circle cx="65" cy="80" r="4" />
                    <circle cx="65" cy="210" r="4" />
                    <circle cx="155" cy="55" r="4.5" />
                    <circle cx="155" cy="145" r="5" fill="#34d399" />
                    <circle cx="155" cy="235" r="4.5" />
                    <circle cx="255" cy="95" r="5" />
                    <circle cx="255" cy="195" r="4.5" fill="#34d399" />
                    <circle cx="340" cy="145" r="6" fill="#ffffff" />
                  </g>
                </svg>

                <div className="relative z-10 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 backdrop-blur text-xs font-medium text-indigo-100 border border-white/15">
                    <Cpu className="h-3.5 w-3.5 text-emerald-400" />
                    Prompting · RAG · No-Code
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
                    Curso Completo
                  </span>
                </div>

                <div className="relative z-10 space-y-2">
                  <Link
                    href={hasEnrollment ? campusHref : checkoutHref}
                    className="inline-flex items-center gap-2 text-xs text-indigo-200 hover:text-white transition-colors"
                  >
                    <span className="h-9 w-9 rounded-full bg-white/20 backdrop-blur flex items-center justify-center border border-white/30">
                      <Play className="h-4 w-4 fill-white text-white ml-0.5" />
                    </span>
                    <span>Acceso inmediato a los {modules.length} módulos HD</span>
                  </Link>
                  <p className="text-lg font-bold leading-snug">
                    {modules.length} módulos + 16 guías PDF descargables
                  </p>
                </div>
              </div>

              <div className="pt-4 px-1 pb-1 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">Pago único transparente</p>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-extrabold text-slate-900">
                      {activePriceFormatted}
                    </span>
                    <span className="text-xs text-slate-500">IVA 21 % incluido</span>
                  </div>
                </div>
                <Link
                  href={hasEnrollment ? campusHref : checkoutHref}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors"
                >
                  {hasEnrollment ? 'Ir al Aula' : 'Matricularme ahora'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stack de Herramientas de IA */}
      <section id="herramientas" className="py-14 bg-white border-y border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Stack tecnológico del programa
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Las herramientas de IA que dominarás paso a paso
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {AI_TOOLS_STACK.map((tool) => (
              <div
                key={tool.name}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 hover:border-indigo-200 hover:bg-white transition-all"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                    {tool.category}
                  </span>
                  <Layers className="h-4 w-4 text-slate-400" />
                </div>
                <h3 className="font-bold text-slate-900">{tool.name}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{tool.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Qué incluye */}
      <section id="incluye" className="py-16 bg-slate-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Qué incluye tu matrícula
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Todo lo necesario para pasar de cero a flujos reales en producción
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {COURSE_BENEFITS.map((benefit) => (
              <div
                key={benefit.title}
                className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm"
              >
                <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center mb-4">
                  {renderBenefitIcon(benefit.iconName)}
                </div>
                <h3 className="font-bold text-slate-900">{benefit.title}</h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Temario de 8 módulos */}
      <section id="temario" className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Programa académico completo
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Temario detallado ({modules.length} módulos)
            </h2>
            <p className="text-slate-600 mt-2">
              Cada módulo combina vídeo en alta definición, manuales PDF descargables y un ejercicio
              práctico guiado.
            </p>
          </div>

          <div className="space-y-3">
            {modules.map((mod) => {
              const isOpen = openModuleId === mod.id;
              return (
                <div
                  key={mod.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden transition-shadow hover:shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => setOpenModuleId(isOpen ? null : mod.id)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-700 font-bold text-sm flex items-center justify-center shrink-0">
                        {String(mod.number).padStart(2, '0')}
                      </span>
                      <div>
                        <h3 className="font-bold text-slate-900">{mod.title}</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {mod.duration} · {mod.toolBadge} · {mod.resourcesCount} PDFs
                        </p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`h-5 w-5 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-indigo-600' : ''
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 border-t border-slate-100 space-y-3 bg-slate-50/50">
                      <p className="text-sm text-slate-700 leading-relaxed">{mod.description}</p>
                      <ul className="space-y-1.5">
                        {mod.keyTakeaways.map((point) => (
                          <li key={point} className="flex items-start gap-2 text-sm text-slate-600">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 px-3.5 py-2.5 text-xs text-indigo-900">
                        <span className="font-semibold">Ejercicio práctico:</span>{' '}
                        {mod.exerciseTitle}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Garantía y Precio */}
      <section className="py-16 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid md:grid-cols-12 gap-8 items-center">
          <div className="md:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-semibold border border-emerald-400/30">
              <ShieldCheck className="h-4 w-4" />
              Garantía de 15 días sin preguntas
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold">
              Empieza hoy con acceso inmediato e ilimitado
            </h2>
            <p className="text-slate-300 leading-relaxed">
              Impartido por <strong>{COURSE_CONFIG.instructorName}</strong> (
              {COURSE_CONFIG.instructorRole}). Si tras probar las primeras lecciones sientes que no
              es para ti, te devolvemos el 100 % de tu dinero.
            </p>
          </div>
          <div className="md:col-span-5 bg-white text-slate-900 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-500">Pago único</span>
              <span className="text-3xl font-extrabold text-slate-900">{activePriceFormatted}</span>
            </div>
            <p className="text-xs text-slate-500">
              IVA del 21 % incluido ({COURSE_CONFIG.basePriceFormatted} base +{' '}
              {COURSE_CONFIG.vatAmountFormatted} IVA)
            </p>
            <ul className="space-y-2 text-sm text-slate-700 pt-1">
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" />
                {modules.length} módulos en vídeo HD bajo demanda
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" />
                16 manuales y plantillas PDF descargables
              </li>
              <li className="flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600" />
                Diploma PDF oficial verificable con código UUID
              </li>
            </ul>
            <Link
              href={hasEnrollment ? campusHref : checkoutHref}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
            >
              <Lock className="h-4 w-4" />
              <span>{hasEnrollment ? 'Ir al Aula Virtual' : 'Comprar ahora con Stripe'}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-16 bg-slate-50">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">Preguntas frecuentes</h2>
          </div>
          <div className="space-y-3">
            {COURSE_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-slate-900 cursor-pointer"
                  >
                    <span>{faq.question}</span>
                    <ChevronDown
                      className={`h-5 w-5 text-slate-400 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-indigo-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Formulario de Contacto persistido en PostgreSQL */}
      <section id="contacto" className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-8">
            <div className="h-11 w-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
              <Mail className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">
              ¿Tienes alguna duda antes de inscribirte?
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Envíanos tu consulta. Quedará registrada para nuestro equipo y recibirás confirmación
              automática por email.
            </p>
          </div>

          {contactSent ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-2">
              <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
              <h3 className="font-bold text-emerald-950">¡Consulta enviada correctamente!</h3>
              <p className="text-sm text-emerald-800">
                Hemos enviado un correo de confirmación a tu bandeja de entrada y te responderemos
                en menos de 24 horas.
              </p>
              <button
                type="button"
                onClick={() => setContactSent(false)}
                className="mt-2 text-xs font-semibold text-emerald-700 underline cursor-pointer"
              >
                Enviar otra consulta
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleContactSubmit}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6 space-y-4"
            >
              {contactError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                  {contactError}
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ej. Laura García"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="laura@empresa.es"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Tu consulta
                </label>
                <textarea
                  rows={4}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Cuéntanos qué necesitas saber sobre el temario, facturación o acceso..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={contactLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>{contactLoading ? 'Enviando consulta...' : 'Enviar consulta'}</span>
              </button>
            </form>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-10 border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>
            © {new Date().getFullYear()} {COURSE_CONFIG.brandName} · Formación en Inteligencia
            Artificial Aplicada
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link href="/verify" className="hover:text-white transition-colors">
              Verificar Diploma
            </Link>
            <Link href="/legal/aviso-legal" className="hover:text-white transition-colors">
              Aviso Legal
            </Link>
            <Link href="/legal/privacidad" className="hover:text-white transition-colors">
              Privacidad
            </Link>
            <Link href="/legal/cookies" className="hover:text-white transition-colors">
              Cookies
            </Link>
            <Link href="/legal/condiciones" className="hover:text-white transition-colors">
              Condiciones
            </Link>
            <button
              type="button"
              onClick={openCookieSettings}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Configurar cookies
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
