export const COURSE_CONFIG = {
  slug: 'ia-generativa-profesional',
  brandName: 'Academia Nexa IA',
  brandTagline: 'Escuela Online de Inteligencia Artificial Aplicada',
  instructorName: 'Álvaro Morales',
  instructorRole: 'Arquitecto de IA Generativa y Automatización · +10 años en producción',
  courseTitle: 'IA Generativa y Automatización Profesional: De Cero a Producción',
  subtitle:
    'Aprende paso a paso a dominar ChatGPT, Claude, Gemini, generación visual, asistentes RAG y automatizaciones sin código para multiplicar tu productividad real.',
  targetAudience: 'Principiantes, profesionales y emprendedores que quieren dominar la IA aplicada',
  priceCents: 2999,
  basePriceCents: 2479,
  vatAmountCents: 520,
  priceFormatted: '29,99 €',
  basePriceFormatted: '24,79 €',
  vatAmountFormatted: '5,20 €',
  rating: '4,9/5',
  studentBadgeCount: '+480 alumnos',
  totalDurationLabel: '4 h 05 min en vídeo HD',
  guaranteeDays: 15,
  supportEmail: 'soporte@academianexaia.es',
};

export const AI_TOOLS_STACK = [
  {
    name: 'ChatGPT (GPT-4o / o3)',
    category: 'Razonamiento y Prompting',
    description:
      'Prompt engineering avanzado, análisis de documentos, proyectos y asistentes personalizados.',
  },
  {
    name: 'Claude 3.7 Sonnet',
    category: 'Redacción y Análisis Largo',
    description:
      'Síntesis precisa de informes extensos, copywriting natural sin tono robótico y código limpio.',
  },
  {
    name: 'Google Gemini',
    category: 'Ecosistema Workspace',
    description:
      'Integración con documentos, hojas de cálculo, investigación rápida y flujos multimodales.',
  },
  {
    name: 'Perplexity AI',
    category: 'Investigación con Fuentes',
    description:
      'Búsqueda verificada con citas en tiempo real para estudios de mercado y análisis sectoriales.',
  },
  {
    name: 'Midjourney & Flux',
    category: 'Generación Visual',
    description:
      'Creación de recursos gráficos, mockups, portadas y piezas consistentes para marca.',
  },
  {
    name: 'Make & n8n',
    category: 'Automatización No-Code',
    description:
      'Conexión de formularios, correos, CRM y modelos de IA trabajando en piloto automático.',
  },
];

export const COURSE_BENEFITS = [
  {
    title: '8 módulos prácticos (4h 05min)',
    description:
      'Lecciones en vídeo HD grabadas paso a paso sobre casos reales de trabajo y negocio, sin relleno.',
    iconName: 'video' as const,
  },
  {
    title: '16 manuales y plantillas PDF',
    description:
      'Frameworks de prompting, bibliotecas de comandos, checklists de privacidad y planos de automatización listos para descargar.',
    iconName: 'file' as const,
  },
  {
    title: 'Ejercicios aplicados desde el día 1',
    description:
      'Cada módulo termina con un reto concreto para implantar la IA en tus tareas reales desde la primera hora.',
    iconName: 'target' as const,
  },
  {
    title: 'Acceso de por vida y actualizaciones',
    description:
      'Pago único de 29,99 € sin suscripciones ni cuotas mensuales. Repite las clases cuando quieras.',
    iconName: 'infinity' as const,
  },
  {
    title: 'Diploma oficial verificable',
    description:
      'Al completar el 100 % de los módulos generas tu certificado PDF oficial con código UUID verificable online.',
    iconName: 'award' as const,
  },
  {
    title: 'Garantía de 15 días sin preguntas',
    description:
      'Si el curso no cumple tus expectativas durante las dos primeras semanas, te devolvemos el 100 %.',
    iconName: 'shield' as const,
  },
];

export const COURSE_FAQS = [
  {
    question: '¿Necesito saber programar o tener conocimientos técnicos previos?',
    answer:
      'No. El curso está diseñado desde cero para principiantes y profesionales de cualquier sector. Todo se explica con lenguaje claro y herramientas visuales sin necesidad de escribir código.',
  },
  {
    question: '¿Tengo que pagar suscripciones caras de herramientas de IA para seguir el curso?',
    answer:
      'No es obligatorio. Casi todos los ejercicios del curso pueden realizarse con las versiones gratuitas de ChatGPT, Claude o Gemini. Además, te enseñamos cuándo merece la pena una cuenta de pago y cómo exprimir primero lo gratuito.',
  },
  {
    question: '¿El pago de 29,99 € incluye el IVA y es un pago único?',
    answer:
      'Exacto. Son 29,99 € totales con IVA del 21 % incluido (24,79 € base + 5,20 € IVA). No hay suscripciones ocultas ni renovaciones automáticas: pagas una vez mediante Stripe y conservas el acceso de por vida.',
  },
  {
    question: '¿Cómo recibo el acceso después de comprar?',
    answer:
      'De forma inmediata. Nada más completarse el pago recibirás tu email de confirmación y bienvenida, y tu acceso al Aula Virtual (/campus) se activará al instante con los 8 módulos y los 16 manuales PDF.',
  },
  {
    question: '¿Me servirá si trabajo en oficina, marketing, educación o negocio propio?',
    answer:
      'Sí. Los módulos cubren redacción, análisis de documentos y hojas de cálculo, creación de contenido, diseño de asistentes RAG a medida y automatización de procesos aplicables a casi cualquier profesión.',
  },
  {
    question: '¿Cómo funciona el Diploma PDF verificable?',
    answer:
      'Cuando marques los 8 módulos como completados dentro del Aula Virtual, el sistema genera un PDF oficial con tu nombre completo, fecha de finalización y un código UUID único verificable públicamente en nuestra web.',
  },
];

export type LegalSlug = 'aviso-legal' | 'privacidad' | 'cookies' | 'condiciones';

export interface LegalPageContent {
  slug: LegalSlug;
  title: string;
  updatedAt: string;
  sections: { heading: string; body: string }[];
}

export const LEGAL_PAGES: Record<LegalSlug, LegalPageContent> = {
  'aviso-legal': {
    slug: 'aviso-legal',
    title: 'Aviso Legal',
    updatedAt: 'Actualizado en noviembre de 2026',
    sections: [
      {
        heading: '1. Datos identificativos del titular',
        body: 'En cumplimiento del artículo 10 de la Ley 34/2002 (LSSI-CE), se informa que la plataforma Academia Nexa IA es operada por Nexa IA Formación Digital S.L., con domicilio en Calle de Velázquez 48, 28001 Madrid (España), NIF B-88451290 y correo electrónico soporte@academianexaia.es.',
      },
      {
        heading: '2. Objeto y ámbito de aplicación',
        body: 'Las presentes condiciones regulan el acceso y uso del portal web y Aula Virtual dedicados al programa "IA Generativa y Automatización Profesional: De Cero a Producción". Los contenidos audiovisuales y manuales PDF están destinados exclusivamente al uso personal del alumno matriculado.',
      },
      {
        heading: '3. Propiedad intelectual e industrial',
        body: 'Los vídeos, textos, plantillas de prompts, guías PDF, logotipos y códigos fuente están protegidos por la normativa vigente de propiedad intelectual. Queda prohibida su reproducción, redistribución o compartición pública sin autorización expresa.',
      },
    ],
  },
  privacidad: {
    slug: 'privacidad',
    title: 'Política de Privacidad',
    updatedAt: 'Actualizado en noviembre de 2026',
    sections: [
      {
        heading: '1. Responsable del tratamiento',
        body: 'Nexa IA Formación Digital S.L. trata los datos personales facilitados por los usuarios conforme al Reglamento General de Protección de Datos (RGPD - UE 2016/679) y la Ley Orgánica 3/2018 (LOPDGDD).',
      },
      {
        heading: '2. Finalidad, base jurídica y conservación',
        body: 'Los datos de nombre, correo electrónico, progreso formativo y facturación se tratan para ejecutar el contrato de compraventa y matrícula, emitir certificados verificables y atender consultas de contacto. Los pagos se procesan de forma segura a través de Stripe sin almacenar datos bancarios en nuestros servidores.',
      },
      {
        heading: '3. Derechos del interesado',
        body: 'Puedes ejercer tus derechos de acceso, rectificación, supresión, limitación, oposición y portabilidad escribiendo a soporte@academianexaia.es adjuntando acreditación de identidad.',
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    title: 'Política de Cookies',
    updatedAt: 'Actualizado en noviembre de 2026',
    sections: [
      {
        heading: '1. Cookies técnicas y estrictamente necesarias',
        body: 'Utilizamos cookies de sesión seguras (Auth.js JWT HttpOnly) imprescindibles para mantener iniciada tu sesión en el Aula Virtual y proteger el acceso a tus contenidos privados, además de la preferencia técnica de consentimiento RGPD (nexa_cookie_consent).',
      },
      {
        heading: '2. Cookies analíticas opcionales',
        body: 'Únicamente si aceptas las cookies analíticas desde el banner de consentimiento o el panel de configuración podrán activarse métricas agregadas de rendimiento de la plataforma.',
      },
      {
        heading: '3. Cómo gestionar o revocar tu consentimiento',
        body: 'Puedes modificar tus preferencias en cualquier momento desde el enlace "Configurar cookies" en el pie de página o eliminar las cookies desde la configuración de tu navegador.',
      },
    ],
  },
  condiciones: {
    slug: 'condiciones',
    title: 'Condiciones de Contratación',
    updatedAt: 'Actualizado en noviembre de 2026',
    sections: [
      {
        heading: '1. Precio e impuestos',
        body: 'El precio total del curso "IA Generativa y Automatización Profesional: De Cero a Producción" es de 29,99 € (IVA del 21 % incluido: 24,79 € base imponible + 5,20 € de IVA). Se trata de un pago único sin suscripciones ni renovaciones.',
      },
      {
        heading: '2. Acceso inmediato y entrega digital',
        body: 'Tras la confirmación del pago por Stripe, la matrícula se activa automáticamente en tu cuenta y puedes acceder de inmediato al Aula Virtual (/campus) y descargar todos los materiales PDF.',
      },
      {
        heading: '3. Garantía de satisfacción de 15 días',
        body: 'Ofrecemos una garantía comercial de devolución íntegra durante 15 días naturales desde la fecha de compra. Para solicitarla, escribe a soporte@academianexaia.es indicando el email asociado a tu pedido.',
      },
    ],
  },
};

export function formatEur(cents: number): string {
  return `${(cents / 100).toFixed(2).replace('.', ',')} €`;
}
