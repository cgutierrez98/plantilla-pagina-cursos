import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

/**
 * Normaliza texto para que sea 100 % compatible con WinAnsiEncoding de pdf-lib StandardFonts
 * (conserva tildes, eñes, signos españoles y símbolo del euro, sustituyendo caracteres especiales).
 */
function sanitizePdfText(input: string): string {
  return input
    .replace(/→/g, '->')
    .replace(/•/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/—|–/g, '-')
    .replace(/[^\x20-\x7E\u00A0-\u00FF€]/g, '');
}

function wrapText(text: string, maxChars: number): string[] {
  const clean = sanitizePdfText(text);
  const words = clean.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length > maxChars) {
      if (current) lines.push(current);
      current = word;
    } else {
      current = (current + ' ' + word).trim();
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateCertificatePdf(params: {
  studentName: string;
  courseTitle: string;
  issuedAt: Date;
  code: string;
  verifyUrl: string;
  instructorName?: string;
}): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  // A4 apaisado: 841.89 x 595.28 puntos
  const page = pdfDoc.addPage([842, 595]);
  const { width, height } = page.getSize();

  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontSerifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontSerifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  const indigo = rgb(0.31, 0.275, 0.898); // #4F46E5
  const slate900 = rgb(0.059, 0.09, 0.165);
  const slate600 = rgb(0.278, 0.333, 0.412);
  const slate400 = rgb(0.58, 0.639, 0.722);
  const emerald = rgb(0.063, 0.725, 0.506); // #10B981
  const cream = rgb(0.988, 0.99, 0.996);

  // Fondo base
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: cream,
  });

  // Marco exterior indigo y marco interior dorado/esmeralda
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    borderColor: indigo,
    borderWidth: 3,
  });

  page.drawRectangle({
    x: 34,
    y: 34,
    width: width - 68,
    height: height - 68,
    borderColor: emerald,
    borderWidth: 1,
  });

  // Banda superior decorativa
  page.drawRectangle({
    x: 34,
    y: height - 92,
    width: width - 68,
    height: 58,
    color: rgb(0.075, 0.09, 0.21),
  });

  const drawCentered = (
    text: string,
    y: number,
    size: number,
    font: typeof fontSans,
    color = slate900
  ) => {
    const clean = sanitizePdfText(text);
    const textWidth = font.widthOfTextAtSize(clean, size);
    page.drawText(clean, {
      x: (width - textWidth) / 2,
      y,
      size,
      font,
      color,
    });
  };

  drawCentered(
    'ACADEMIA NEXA IA  |  ESCUELA DE INTELIGENCIA ARTIFICIAL APLICADA',
    height - 68,
    12,
    fontSansBold,
    rgb(1, 1, 1)
  );

  drawCentered('CERTIFICADO OFICIAL DE APROVECHAMIENTO', height - 140, 22, fontSerifBold, indigo);

  drawCentered(
    'Por la presente se acredita que',
    height - 180,
    13,
    fontSans,
    slate600
  );

  // Nombre del alumno destacado
  drawCentered(params.studentName, height - 230, 34, fontSerifBold, slate900);

  page.drawLine({
    start: { x: 180, y: height - 246 },
    end: { x: width - 180, y: height - 246 },
    thickness: 1.5,
    color: emerald,
  });

  drawCentered(
    'ha completado satisfactoriamente el 100 % de los módulos teóricos, ejercicios prácticos y evaluación del programa:',
    height - 278,
    12,
    fontSans,
    slate600
  );

  const titleLines = wrapText(params.courseTitle, 64);
  let titleY = height - 316;
  for (const line of titleLines) {
    drawCentered(line, titleY, 19, fontSerifItalic, slate900);
    titleY -= 24;
  }

  drawCentered(
    'Programa completo de 8 módulos (4 h 05 min) · Prompting, Asistentes GPT y Automatización No-Code',
    titleY - 12,
    10.5,
    fontSans,
    slate600
  );

  const formattedDate = params.issuedAt.toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Bloque inferior: Fecha, Firma y Código de Verificación
  const bottomY = 98;

  // Izquierda: Fecha de emisión
  page.drawText('Fecha de emisión', {
    x: 72,
    y: bottomY + 28,
    size: 9,
    font: fontSansBold,
    color: slate400,
  });
  page.drawText(sanitizePdfText(formattedDate), {
    x: 72,
    y: bottomY + 12,
    size: 12,
    font: fontSansBold,
    color: slate900,
  });
  page.drawText('Madrid, España', {
    x: 72,
    y: bottomY - 4,
    size: 10,
    font: fontSans,
    color: slate600,
  });

  // Centro: Firma dirección académica
  const instructor = sanitizePdfText(params.instructorName || 'Álvaro Morales');
  drawCentered(instructor, bottomY + 20, 15, fontSerifItalic, indigo);
  page.drawLine({
    start: { x: width / 2 - 90, y: bottomY + 14 },
    end: { x: width / 2 + 90, y: bottomY + 14 },
    thickness: 0.8,
    color: slate400,
  });
  drawCentered('Director Académico · Academia Nexa IA', bottomY - 2, 9.5, fontSans, slate600);

  // Derecha: Código único verificable
  const codeText = `ID: ${params.code}`;
  const codeWidth = fontSansBold.widthOfTextAtSize(codeText, 9);
  page.drawText('Verificación oficial', {
    x: width - 72 - Math.max(codeWidth, 140),
    y: bottomY + 28,
    size: 9,
    font: fontSansBold,
    color: emerald,
  });
  page.drawText(codeText, {
    x: width - 72 - Math.max(codeWidth, 140),
    y: bottomY + 12,
    size: 9,
    font: fontSansBold,
    color: slate900,
  });
  page.drawText(sanitizePdfText(params.verifyUrl), {
    x: width - 72 - Math.max(codeWidth, 140),
    y: bottomY - 4,
    size: 7.5,
    font: fontSans,
    color: slate600,
  });

  // Pie de página
  drawCentered(
    'Documento expedido digitalmente por Academia Nexa IA · Autenticidad verificable en línea mediante el código UUID.',
    48,
    8.5,
    fontSans,
    slate400
  );

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

export async function generateManualPdf(params: {
  moduleNumber: number;
  moduleTitle: string;
  resourceTitle: string;
  description: string;
  summary: string;
  keyTakeaways: string[];
  exerciseTitle: string;
  exerciseInstructions: string;
}): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // A4 vertical
  const { width, height } = page.getSize();

  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const indigo = rgb(0.31, 0.275, 0.898);
  const slate900 = rgb(0.059, 0.09, 0.165);
  const slate600 = rgb(0.278, 0.333, 0.412);
  const emerald = rgb(0.063, 0.725, 0.506);

  // Cabecera
  page.drawRectangle({
    x: 0,
    y: height - 96,
    width,
    height: 96,
    color: rgb(0.094, 0.114, 0.255),
  });

  page.drawText('ACADEMIA NEXA IA - MATERIAL OFICIAL DEL ALUMNO', {
    x: 44,
    y: height - 38,
    size: 10,
    font: fontSansBold,
    color: emerald,
  });

  page.drawText(
    sanitizePdfText(`Módulo ${String(params.moduleNumber).padStart(2, '0')}: ${params.moduleTitle}`),
    {
      x: 44,
      y: height - 64,
      size: 14,
      font: fontSansBold,
      color: rgb(1, 1, 1),
    }
  );

  let y = height - 134;

  // Título del manual
  for (const line of wrapText(params.resourceTitle, 58)) {
    page.drawText(line, {
      x: 44,
      y,
      size: 17,
      font: fontSansBold,
      color: indigo,
    });
    y -= 22;
  }

  y -= 6;
  for (const line of wrapText(params.description, 84)) {
    page.drawText(line, {
      x: 44,
      y,
      size: 10.5,
      font: fontSans,
      color: slate600,
    });
    y -= 15;
  }

  y -= 16;
  page.drawLine({
    start: { x: 44, y },
    end: { x: width - 44, y },
    thickness: 1,
    color: rgb(0.886, 0.91, 0.941),
  });

  y -= 24;
  page.drawText('Resumen ejecutivo del módulo', {
    x: 44,
    y,
    size: 12.5,
    font: fontSansBold,
    color: slate900,
  });
  y -= 18;

  for (const line of wrapText(params.summary, 84)) {
    page.drawText(line, {
      x: 44,
      y,
      size: 10.5,
      font: fontSans,
      color: slate600,
    });
    y -= 15;
  }

  y -= 16;
  page.drawText('Puntos clave y metodología aplicada', {
    x: 44,
    y,
    size: 12.5,
    font: fontSansBold,
    color: slate900,
  });
  y -= 18;

  for (const item of params.keyTakeaways) {
    const lines = wrapText(`- ${item}`, 80);
    for (const line of lines) {
      page.drawText(line, {
        x: 50,
        y,
        size: 10.5,
        font: fontSans,
        color: slate600,
      });
      y -= 15;
    }
    y -= 4;
  }

  y -= 14;
  page.drawRectangle({
    x: 44,
    y: Math.max(y - 115, 76),
    width: width - 88,
    height: 120,
    color: rgb(0.945, 0.96, 0.996),
    borderColor: indigo,
    borderWidth: 1,
  });

  let boxY = y - 18;
  page.drawText(sanitizePdfText(`Ejercicio práctico: ${params.exerciseTitle}`), {
    x: 58,
    y: boxY,
    size: 11.5,
    font: fontSansBold,
    color: indigo,
  });
  boxY -= 18;

  for (const line of wrapText(params.exerciseInstructions, 76)) {
    page.drawText(line, {
      x: 58,
      y: boxY,
      size: 10,
      font: fontSans,
      color: slate900,
    });
    boxY -= 14;
  }

  page.drawText(
    'Academia Nexa IA · Uso exclusivo para alumnos matriculados · soporte@academianexaia.es',
    {
      x: 44,
      y: 36,
      size: 8.5,
      font: fontSans,
      color: slate600,
    }
  );

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

