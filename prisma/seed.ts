import fs from 'node:fs';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma';
import { CERTIFICATES_BUCKET, MATERIALS_BUCKET, objectExists, uploadObject } from '../src/lib/s3';
import { generateCertificatePdf, generateManualPdf } from '../src/lib/pdf';

const MODULES_SEED = [
  {
    number: 1,
    title: 'Fundamentos de la IA generativa y elección de modelos',
    duration: '22:10',
    durationSeconds: 1330,
    summary:
      'Entiende cómo funcionan los modelos de lenguaje actuales y cuándo elegir ChatGPT, Claude o Gemini según cada tarea.',
    description:
      'Empezamos desde cero y sin tecnicismos innecesarios: qué hace realmente un modelo de IA generativa, qué diferencias prácticas existen entre sus versiones gratuitas y de pago, y cómo evitar errores típicos como las alucinaciones o la fuga de datos sensibles.',
    keyTakeaways: [
      'Mapa comparativo de modelos: cuándo usar razonamiento profundo, redacción larga o búsqueda web.',
      'Configuración segura de privacidad: cómo desactivar el entrenamiento con tus datos de empresa.',
      'Criterios reales para saber qué tareas delegar en la IA y cuáles supervisar siempre.',
    ],
    exerciseTitle: 'Auditoría de tus 5 tareas semanales repetitivas',
    exerciseInstructions:
      'Lista cinco tareas habituales de tu semana laboral (emails, resúmenes, informes o ideas) y clasifícalas en la plantilla del módulo indicando qué modelo de IA encaja mejor con cada una.',
    toolBadge: 'ChatGPT · Claude · Gemini',
    accentTheme: 'from-slate-900 via-indigo-950 to-slate-900',
    resources: [
      {
        title: 'Mapa comparativo de herramientas IA 2026',
        filename: 'Modulo-01-Mapa-Herramientas-IA.pdf',
        description: 'Tabla práctica con puntos fuertes de ChatGPT, Claude, Gemini y Perplexity.',
      },
      {
        title: 'Checklist de privacidad y uso seguro en empresas',
        filename: 'Modulo-01-Checklist-Privacidad-IA.pdf',
        description:
          'Buenas prácticas para trabajar con documentos internos sin comprometer datos.',
      },
    ],
  },
  {
    number: 2,
    title: 'Ingeniería de Prompts de nivel profesional',
    duration: '29:45',
    durationSeconds: 1785,
    summary:
      'Deja de obtener respuestas genéricas: domina la estructura Rol + Contexto + Tarea + Formato + Restricciones.',
    description:
      'La diferencia entre un resultado mediocre y uno brillante está en cómo formulas la petición. Aprenderás frameworks reutilizables de prompting, técnica de ejemplos previos (few-shot), cadena de pensamiento e iteración rápida para clavar el tono a la primera.',
    keyTakeaways: [
      'Fórmula de 5 bloques para construir prompts precisos y repetibles en cualquier sector.',
      'Cómo dar ejemplos reales de tu estilo para que la IA escriba exactamente como tú.',
      'Técnica de autocrítica: pedir al modelo que evalúe y mejore su propia respuesta.',
    ],
    exerciseTitle: 'Construcción de tu primer prompt maestro reutilizable',
    exerciseInstructions:
      'Toma una petición simple que suelas hacer en un renglón, reescríbela aplicando los 5 bloques del framework y compara la calidad de ambas respuestas en tu chat.',
    toolBadge: 'Prompting · Few-Shot · CoT',
    accentTheme: 'from-indigo-950 via-slate-900 to-emerald-950',
    resources: [
      {
        title: 'Guía definitiva de Frameworks de Prompting',
        filename: 'Modulo-02-Frameworks-Prompting.pdf',
        description: 'Plantillas listas para copiar y adaptar con ejemplos comentados.',
      },
      {
        title: 'Biblioteca de 30 modificadores de tono y formato',
        filename: 'Modulo-02-Biblioteca-Modificadores.pdf',
        description: 'Instrucciones clave para tablas, resúmenes ejecutivos, guiones y checklists.',
      },
    ],
  },
  {
    number: 3,
    title: 'Productividad diaria: correos, reuniones y documentos',
    duration: '26:20',
    durationSeconds: 1580,
    summary:
      'Reduce a la mitad el tiempo frente a la bandeja de entrada, sintetiza PDFs extensos y genera actas accionables.',
    description:
      'Aplicamos la IA a tu día a día inmediato. Verás flujos prácticos para redactar respuestas difíciles manteniendo la empatía, extraer conclusiones clave de contratos o informes largos y transformar transcripciones de reuniones en listas de tareas con responsables.',
    keyTakeaways: [
      'Flujo rápido para resumir documentos de 40 páginas sin perder cifras ni cláusulas críticas.',
      'Transformación automática de notas desordenadas en actas claras con próximos pasos.',
      'Plantillas de correo para seguimiento comercial, atención al cliente y comunicación interna.',
    ],
    exerciseTitle: 'Procesado de un PDF largo y acta de reunión',
    exerciseInstructions:
      'Sube un documento PDF real o de muestra y solicita un resumen ejecutivo en 5 puntos, una tabla de riesgos detectados y 3 preguntas clave para la siguiente reunión.',
    toolBadge: 'Docs · PDF · Resúmenes',
    accentTheme: 'from-slate-950 via-indigo-900 to-slate-900',
    resources: [
      {
        title: 'Pack de 20 prompts para gestión de correo y actas',
        filename: 'Modulo-03-Prompts-Correo-Actas.pdf',
        description: 'Respuestas rápidas para clientes, proveedores y resúmenes de videollamadas.',
      },
      {
        title: 'Guía de análisis rápido de documentos PDF',
        filename: 'Modulo-03-Analisis-Documentos-PDF.pdf',
        description: 'Secuencia de preguntas para verificar datos y extraer conclusiones fiables.',
      },
    ],
  },
  {
    number: 4,
    title: 'Creación de contenido, copywriting y estrategia digital',
    duration: '31:15',
    durationSeconds: 1875,
    summary:
      'Planifica calendarios editoriales, redacta publicaciones con gancho y adapta una sola idea a múltiples canales.',
    description:
      'Aprende a usar la IA como copiloto creativo sin sonar robótico. Trabajamos investigación de audiencia, ángulos persuasivos para páginas de venta, guiones de vídeo corto y reutilización de contenido (de un artículo largo a carrusel, newsletter y publicaciones en LinkedIn).',
    keyTakeaways: [
      'Definición de voz de marca para eliminar muletillas típicas de textos generados por IA.',
      'Matriz de reciclaje de contenido: 1 pieza central convertida en 6 formatos distintos.',
      'Estructuras de copywriting (AIDA y PAS) aplicadas a landing pages y emails.',
    ],
    exerciseTitle: 'Campaña multicanal desde una idea base',
    exerciseInstructions:
      'Define un producto o servicio concreto y genera con la guía de voz de marca un borrador de email promocional, tres titulares alternativos y un guion de vídeo de 45 segundos.',
    toolBadge: 'Copywriting · Contenido · SEO',
    accentTheme: 'from-slate-900 via-blue-950 to-indigo-950',
    resources: [
      {
        title: 'Plantilla de Guía de Voz de Marca para IA',
        filename: 'Modulo-04-Guia-Voz-Marca.pdf',
        description: 'Documento maestro para que cualquier modelo adopte tu estilo editorial.',
      },
      {
        title: 'Prompts de Copywriting y Calendario Editorial',
        filename: 'Modulo-04-Copywriting-Editorial.pdf',
        description: 'Estructuras probadas para newsletters, redes sociales y páginas de captura.',
      },
    ],
  },
  {
    number: 5,
    title: 'Generación de imágenes y recursos visuales con IA',
    duration: '27:50',
    durationSeconds: 1670,
    summary:
      'Crea ilustraciones, mockups y visuales coherentes para tus proyectos dominando composición, estilo e iluminación.',
    description:
      'No necesitas ser diseñador para obtener recursos visuales profesionales. Descubrirás cómo estructurar prompts visuales (sujeto, encuadre, iluminación, paleta y relación de aspecto), mantener coherencia estética entre varias imágenes y editar detalles concretos.',
    keyTakeaways: [
      'Anatomía de un prompt visual efectivo: estilo, lente, luz, fondo y proporciones.',
      'Cómo generar fondos limpios para presentaciones, portadas de cursos y anuncios.',
      'Criterios legales básicos y retoque rápido para integrar textos o logotipos reales.',
    ],
    exerciseTitle: 'Serie visual coherente de 3 piezas para marca',
    exerciseInstructions:
      'Genera tres imágenes con la misma paleta cromática y estilo (una portada horizontal 16:9, un icono o ilustración minimalista y un recurso vertical) manteniendo la coherencia visual.',
    toolBadge: 'Diseño IA · Visuales · Mockups',
    accentTheme: 'from-indigo-950 via-slate-900 to-cyan-950',
    resources: [
      {
        title: 'Diccionario visual de estilos, luz y encuadres',
        filename: 'Modulo-05-Diccionario-Prompts-Visuales.pdf',
        description:
          'Términos exactos para controlar estética fotográfica, 3D o ilustración vectorial.',
      },
      {
        title: 'Checklist de coherencia gráfica para negocios',
        filename: 'Modulo-05-Coherencia-Grafica.pdf',
        description: 'Formatos, resoluciones y revisión de detalles antes de publicar.',
      },
    ],
  },
  {
    number: 6,
    title: 'Análisis de datos, hojas de cálculo y presentaciones',
    duration: '33:05',
    durationSeconds: 1985,
    summary:
      'Limpia tablas CSV, crea fórmulas complejas en Excel o Google Sheets y convierte números en gráficos claros.',
    description:
      'Convierte a la IA en tu analista de datos personal. Aprenderás a pedir fórmulas sin memorizar sintaxis, detectar anomalías en tablas de ventas o gastos, generar resúmenes ejecutivos listos para dirección y estructurar presentaciones visuales en minutos.',
    keyTakeaways: [
      'Generación y depuración de fórmulas en Excel y Google Sheets explicadas paso a paso.',
      'Limpieza de datos desordenados, unificación de formatos y detección de duplicados.',
      'Transformación de métricas clave en guiones de diapositivas claros y persuasivos.',
    ],
    exerciseTitle: 'Informe mensual automático desde hoja de cálculo',
    exerciseInstructions:
      'Utiliza una tabla de ventas o gastos ficticia, pide a la IA detectar las 3 tendencias principales, redactar la fórmula de variación porcentual y proponer la estructura de 5 diapositivas.',
    toolBadge: 'Excel · Sheets · Análisis CSV',
    accentTheme: 'from-slate-950 via-violet-950 to-indigo-950',
    resources: [
      {
        title: 'Guía de Prompts para Excel y Google Sheets',
        filename: 'Modulo-06-Prompts-Excel-Sheets.pdf',
        description: 'Casos prácticos con BUSCARX, tablas dinámicas, condicionales y limpieza CSV.',
      },
      {
        title: 'Estructura de presentaciones ejecutivas con IA',
        filename: 'Modulo-06-Presentaciones-Ejecutivas.pdf',
        description: 'Plantilla de storytelling con datos para defender propuestas ante clientes.',
      },
    ],
  },
  {
    number: 7,
    title: 'Crea tus propios Asistentes y GPTs personalizados',
    duration: '35:40',
    durationSeconds: 2140,
    summary:
      'Diseña asistentes a medida entrenados con tus documentos, procedimientos internos y reglas de negocio.',
    description:
      'Deja de copiar y pegar las mismas instrucciones todos los días. En este módulo empaquetamos tu conocimiento en asistentes personalizados (GPTs o Proyectos) cargados con tus manuales, catálogos y ejemplos para que respondan como un miembro experto de tu equipo.',
    keyTakeaways: [
      'Arquitectura de un buen asistente: instrucciones del sistema, límites y base documental.',
      'Preparación de archivos de conocimiento (FAQ, tarifas, manuales) para respuestas exactas.',
      'Pruebas de estrés: cómo detectar fallos antes de compartir el asistente con tu equipo.',
    ],
    exerciseTitle: 'Diseño de un asistente especialista en tu área',
    exerciseInstructions:
      'Redacta las instrucciones del sistema de un asistente concreto (ej. Soporte al cliente, Revisor de propuestas o Tutor de estudio), añade un documento de contexto y realiza 4 pruebas reales.',
    toolBadge: 'GPTs · Proyectos · Base RAG',
    accentTheme: 'from-slate-900 via-cyan-950 to-indigo-950',
    resources: [
      {
        title: 'Plantilla de System Prompt para Asistentes',
        filename: 'Modulo-07-Plantilla-Asistentes-GPT.pdf',
        description: 'Esqueleto completo con reglas de rol, tono, formato y control de errores.',
      },
      {
        title: 'Guía para preparar bases de conocimiento (RAG)',
        filename: 'Modulo-07-Bases-Conocimiento.pdf',
        description:
          'Cómo estructurar PDFs y textos para que tu asistente recupere datos sin inventar.',
      },
    ],
  },
  {
    number: 8,
    title: 'Automatización sin código y flujos de trabajo con IA',
    duration: '38:30',
    durationSeconds: 2310,
    summary:
      'Conecta formularios, emails y hojas de cálculo con nodos de IA para que tus procesos trabajen en piloto automático.',
    description:
      'El cierre práctico del programa: unimos todo lo aprendido creando flujos automáticos sin escribir código mediante disparadores, acciones y llamadas a modelos de IA. Verás ejemplos completos de clasificación de leads, resúmenes automáticos y envío de respuestas.',
    keyTakeaways: [
      'Lógica de automatización visual: Disparador (Trigger) -> Procesado con IA -> Acción final.',
      'Cómo estructurar salidas en formato limpio (JSON o campos fijos) para conectar apps.',
      'Control de costes por uso, validación humana y registro de errores en tus flujos.',
    ],
    exerciseTitle: 'Diseño de tu primer flujo automático de principio a fin',
    exerciseInstructions:
      'Dibuja en la ficha práctica un flujo completo conectando un formulario de entrada, un paso de clasificación/resumen con IA y el envío automático a una hoja de cálculo o correo.',
    toolBadge: 'No-Code · Make · Flujos IA',
    accentTheme: 'from-indigo-950 via-emerald-950 to-slate-900',
    resources: [
      {
        title: 'Planos de 5 automatizaciones listas para replicar',
        filename: 'Modulo-08-Planos-Automatizacion-IA.pdf',
        description: 'Diagramas paso a paso para Make, Zapier o n8n sin programar.',
      },
      {
        title: 'Hoja de ruta de implementación en 30 días',
        filename: 'Modulo-08-Hoja-Ruta-30-Dias.pdf',
        description: 'Plan semanal para consolidar hábitos de productividad con IA.',
      },
    ],
  },
];

function formatSizeLabel(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

async function main() {
  console.log('[Seed] Iniciando carga de Academia Nexa IA...');
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  // 1. Curso principal
  const course = await prisma.course.upsert({
    where: { slug: 'ia-generativa-profesional' },
    update: {
      title: 'IA Generativa y Automatización Profesional: De Cero a Producción',
      subtitle:
        'Aprende paso a paso a dominar ChatGPT, Claude, Gemini, generación visual, asistentes RAG y automatizaciones sin código.',
      priceCents: 2999,
      currency: 'EUR',
      vatRate: 21,
      published: true,
    },
    create: {
      slug: 'ia-generativa-profesional',
      title: 'IA Generativa y Automatización Profesional: De Cero a Producción',
      subtitle:
        'Aprende paso a paso a dominar ChatGPT, Claude, Gemini, generación visual, asistentes RAG y automatizaciones sin código.',
      priceCents: 2999,
      currency: 'EUR',
      vatRate: 21,
      published: true,
    },
  });

  // Cargar vídeo MP4 de muestra si existe en el contenedor
  const sampleVideoPath = '/app/seed-assets/sample-lesson.mp4';
  const sampleVideoBuffer = fs.existsSync(sampleVideoPath)
    ? fs.readFileSync(sampleVideoPath)
    : null;

  // 2. Módulos y recursos PDF/Video en MinIO
  const createdModules: Array<{ id: string; number: number; durationSeconds: number }> = [];

  for (const mod of MODULES_SEED) {
    const videoKey = `videos/modulo-${String(mod.number).padStart(2, '0')}.mp4`;
    const videoFilename = `Leccion-${String(mod.number).padStart(2, '0')}-Academia-Nexa-IA.mp4`;

    if (sampleVideoBuffer) {
      const exists = await objectExists(MATERIALS_BUCKET, videoKey);
      if (!exists) {
        await uploadObject(MATERIALS_BUCKET, videoKey, sampleVideoBuffer, 'video/mp4');
      }
    }

    const dbModule = await prisma.module.upsert({
      where: {
        courseId_number: {
          courseId: course.id,
          number: mod.number,
        },
      },
      update: {
        title: mod.title,
        duration: mod.duration,
        durationSeconds: mod.durationSeconds,
        summary: mod.summary,
        description: mod.description,
        keyTakeaways: mod.keyTakeaways,
        exerciseTitle: mod.exerciseTitle,
        exerciseInstructions: mod.exerciseInstructions,
        toolBadge: mod.toolBadge,
        accentTheme: mod.accentTheme,
        videoKey,
        videoFilename,
      },
      create: {
        courseId: course.id,
        number: mod.number,
        title: mod.title,
        duration: mod.duration,
        durationSeconds: mod.durationSeconds,
        summary: mod.summary,
        description: mod.description,
        keyTakeaways: mod.keyTakeaways,
        exerciseTitle: mod.exerciseTitle,
        exerciseInstructions: mod.exerciseInstructions,
        toolBadge: mod.toolBadge,
        accentTheme: mod.accentTheme,
        videoKey,
        videoFilename,
        published: true,
      },
    });

    createdModules.push({
      id: dbModule.id,
      number: dbModule.number,
      durationSeconds: dbModule.durationSeconds,
    });

    for (const res of mod.resources) {
      const fileKey = `pdfs/${res.filename}`;
      const existingResource = await prisma.resource.findFirst({
        where: { moduleId: dbModule.id, fileKey },
      });

      const pdfExistsInMinio = await objectExists(MATERIALS_BUCKET, fileKey);
      let pdfSizeLabel = existingResource?.sizeLabel || '120 KB';

      if (!pdfExistsInMinio) {
        const pdfBuffer = await generateManualPdf({
          moduleNumber: mod.number,
          moduleTitle: mod.title,
          resourceTitle: res.title,
          description: res.description,
          summary: mod.summary,
          keyTakeaways: mod.keyTakeaways,
          exerciseTitle: mod.exerciseTitle,
          exerciseInstructions: mod.exerciseInstructions,
        });
        await uploadObject(MATERIALS_BUCKET, fileKey, pdfBuffer, 'application/pdf');
        pdfSizeLabel = formatSizeLabel(pdfBuffer.length);
      }

      if (!existingResource) {
        await prisma.resource.create({
          data: {
            moduleId: dbModule.id,
            title: res.title,
            description: res.description,
            filename: res.filename,
            fileKey,
            sizeLabel: pdfSizeLabel,
            mimeType: 'application/pdf',
          },
        });
      }
    }
  }

  // 3. Usuarios obligatorios del seed (Admin y Alumno) desde variables de entorno
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const studentPassword = process.env.SEED_STUDENT_PASSWORD;
  if (!adminPassword || !studentPassword) {
    throw new Error(
      'Faltan SEED_ADMIN_PASSWORD o SEED_STUDENT_PASSWORD en las variables de entorno.'
    );
  }

  const adminHash = await bcrypt.hash(adminPassword, 10);
  await prisma.user.upsert({
    where: { email: 'admin@academia-ia.local' },
    update: { name: 'Álvaro Morales (Admin)', role: 'ADMIN' },
    create: {
      name: 'Álvaro Morales (Admin)',
      email: 'admin@academia-ia.local',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  const studentHash = await bcrypt.hash(studentPassword, 10);
  const demoStudent = await prisma.user.upsert({
    where: { email: 'alumno@academia-ia.local' },
    update: { name: 'Carlos Mendoza López', role: 'STUDENT' },
    create: {
      name: 'Carlos Mendoza López',
      email: 'alumno@academia-ia.local',
      passwordHash: studentHash,
      role: 'STUDENT',
    },
  });

  await prisma.enrollment.upsert({
    where: {
      userId_courseId: {
        userId: demoStudent.id,
        courseId: course.id,
      },
    },
    update: {},
    create: {
      userId: demoStudent.id,
      courseId: course.id,
      enrolledAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    },
  });

  const demoOrderExist = await prisma.order.findFirst({
    where: { userId: demoStudent.id, courseId: course.id, status: 'PAID' },
  });
  if (!demoOrderExist) {
    await prisma.order.create({
      data: {
        userId: demoStudent.id,
        courseId: course.id,
        amountCents: 2999,
        baseAmountCents: 2479,
        vatAmountCents: 520,
        currency: 'EUR',
        stripeSessionId: 'cs_test_seed_alumno_principal',
        stripePaymentIntentId: 'pi_test_seed_alumno_principal',
        status: 'PAID',
        paidAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      },
    });
  }

  // Alumno de prueba con 7/8 módulos completados para demostrar la obtención real del diploma al completar el 8º
  for (const mod of createdModules.filter((m) => m.number <= 7)) {
    await prisma.moduleProgress.upsert({
      where: {
        userId_moduleId: {
          userId: demoStudent.id,
          moduleId: mod.id,
        },
      },
      update: {
        watchedSeconds: mod.durationSeconds,
        videoCompleted: true,
      },
      create: {
        userId: demoStudent.id,
        moduleId: mod.id,
        watchedSeconds: mod.durationSeconds,
        videoCompleted: true,
        completed: true,
        completedAt: new Date(Date.now() - (8 - mod.number) * 12 * 60 * 60 * 1000),
      },
    });
  }

  // 4. Alumnos adicionales realistas para métricas y verificación pública
  const extraStudents = [
    {
      name: 'Javier Morales Ruiz',
      email: 'j.morales@consultoriadigital.es',
      completedCount: 8,
      certificateCode: 'a1b2c3d4-e5f6-4a7b-8c9d-000000000001',
      daysAgo: 14,
    },
    {
      name: 'Elena Navarro Castro',
      email: 'elena.navarro@gmail.com',
      completedCount: 8,
      certificateCode: 'a1b2c3d4-e5f6-4a7b-8c9d-000000000002',
      daysAgo: 11,
    },
    {
      name: 'Lucía Fernández Gómez',
      email: 'lucia.fernandez@correo.es',
      completedCount: 3,
      daysAgo: 5,
    },
    {
      name: 'Sergio Pardo Méndez',
      email: 'sergio.pardo@outlook.es',
      completedCount: 5,
      daysAgo: 7,
    },
    {
      name: 'Paula Ibáñez Torres',
      email: 'paula.ibanez@yahoo.es',
      completedCount: 1,
      daysAgo: 3,
    },
  ];

  for (const stu of extraStudents) {
    const user = await prisma.user.upsert({
      where: { email: stu.email },
      update: { name: stu.name },
      create: {
        name: stu.name,
        email: stu.email,
        passwordHash: studentHash,
        role: 'STUDENT',
      },
    });

    const enrolledDate = new Date(Date.now() - stu.daysAgo * 24 * 60 * 60 * 1000);

    await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: user.id,
          courseId: course.id,
        },
      },
      update: {},
      create: {
        userId: user.id,
        courseId: course.id,
        enrolledAt: enrolledDate,
        completedAt: stu.completedCount === 8 ? new Date() : null,
      },
    });

    const existingOrder = await prisma.order.findFirst({
      where: { userId: user.id, courseId: course.id, status: 'PAID' },
    });
    if (!existingOrder) {
      await prisma.order.create({
        data: {
          userId: user.id,
          courseId: course.id,
          amountCents: 2999,
          baseAmountCents: 2479,
          vatAmountCents: 520,
          currency: 'EUR',
          stripeSessionId: `cs_test_seed_${user.id}`,
          stripePaymentIntentId: `pi_test_seed_${user.id}`,
          status: 'PAID',
          paidAt: enrolledDate,
        },
      });
    }

    for (const mod of createdModules.filter((m) => m.number <= stu.completedCount)) {
      await prisma.moduleProgress.upsert({
        where: {
          userId_moduleId: {
            userId: user.id,
            moduleId: mod.id,
          },
        },
        update: {
          watchedSeconds: mod.durationSeconds,
          videoCompleted: true,
        },
        create: {
          userId: user.id,
          moduleId: mod.id,
          watchedSeconds: mod.durationSeconds,
          videoCompleted: true,
          completed: true,
          completedAt: enrolledDate,
        },
      });
    }

    if (stu.certificateCode) {
      const pdfKey = `${stu.certificateCode}.pdf`;
      const certExistsInMinio = await objectExists(CERTIFICATES_BUCKET, pdfKey);
      if (!certExistsInMinio) {
        const certBuffer = await generateCertificatePdf({
          studentName: stu.name,
          courseTitle: course.title,
          issuedAt: new Date(),
          code: stu.certificateCode,
          verifyUrl: `${appUrl}/verify/${stu.certificateCode}`,
        });
        await uploadObject(CERTIFICATES_BUCKET, pdfKey, certBuffer, 'application/pdf');
      }

      await prisma.certificate.upsert({
        where: {
          userId_courseId: {
            userId: user.id,
            courseId: course.id,
          },
        },
        update: {},
        create: {
          code: stu.certificateCode,
          userId: user.id,
          courseId: course.id,
          studentName: stu.name,
          courseTitle: course.title,
          pdfKey,
        },
      });
    }
  }

  // 5. Automatizaciones de email
  const automations = [
    {
      key: 'WELCOME' as const,
      name: 'Email de Bienvenida y Acceso',
      trigger: 'Al confirmarse el pago único de 29,99 € en Stripe',
      subject: '¡Bienvenido/a a Academia Nexa IA! Tu acceso al Aula Virtual ya está activo',
      enabled: true,
    },
    {
      key: 'RECOVERY' as const,
      name: 'Recordatorio de Continuidad (7 días)',
      trigger: 'Si el alumno lleva 7 días sin avanzar de módulo',
      subject: 'Tus prompts te esperan: retoma tu siguiente lección de IA aplicada',
      enabled: true,
    },
    {
      key: 'DIPLOMA' as const,
      name: 'Envío Automático de Diploma PDF',
      trigger: 'Al alcanzar el 100 % (8/8 módulos completados)',
      subject: '¡Enhorabuena! Aquí tienes tu Diploma Oficial de Academia Nexa IA',
      enabled: true,
    },
  ];

  for (const auto of automations) {
    await prisma.automationSetting.upsert({
      where: { key: auto.key },
      update: {},
      create: auto,
    });
  }

  // 6. Logs iniciales y mensajes de contacto si la tabla está vacía
  const logCount = await prisma.emailLog.count();
  if (logCount === 0) {
    await prisma.emailLog.createMany({
      data: [
        {
          recipientName: 'Carlos Mendoza López',
          recipientEmail: 'alumno@academia-ia.local',
          type: 'WELCOME',
          subject: '¡Bienvenido/a a Academia Nexa IA! Tu acceso al Aula Virtual ya está activo',
          status: 'SENT',
        },
        {
          recipientName: 'Elena Navarro Castro',
          recipientEmail: 'elena.navarro@gmail.com',
          type: 'DIPLOMA',
          subject: '¡Enhorabuena! Aquí tienes tu Diploma Oficial de Academia Nexa IA',
          status: 'SENT',
        },
        {
          recipientName: 'Javier Morales Ruiz',
          recipientEmail: 'j.morales@consultoriadigital.es',
          type: 'PURCHASE_CONFIRMATION',
          subject: 'Confirmación de matrícula y recibo (29,99 €) - Academia Nexa IA',
          status: 'SENT',
        },
      ],
    });
  }

  const contactCount = await prisma.contactMessage.count();
  if (contactCount === 0) {
    await prisma.contactMessage.createMany({
      data: [
        {
          name: 'Marta Domínguez',
          email: 'marta.dominguez@empresa.es',
          message: '¿Emitís factura con IVA desglosado para formación bonificada de empresa?',
          read: false,
        },
        {
          name: 'Roberto Castillo',
          email: 'roberto.castillo@gmail.com',
          message:
            'Hola, ¿las automatizaciones del módulo 8 funcionan con cuentas gratuitas de Make?',
          read: true,
        },
      ],
    });
  }

  console.log('[Seed] Carga completada con éxito.');
}

main()
  .catch((err) => {
    console.error('[Seed] Error fatal:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
