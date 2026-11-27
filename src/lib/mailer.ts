import nodemailer from 'nodemailer';
import { EmailStatus, EmailType } from '@prisma/client';
import { prisma } from './prisma';
import { escapeHtml } from './sanitize';

const smtpHost = process.env.SMTP_HOST || 'mailpit';
const smtpPort = Number(process.env.SMTP_PORT || '1025');
const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;
const smtpUser = process.env.SMTP_USER || '';
const smtpPass = process.env.SMTP_PASS || '';
const smtpFrom = process.env.SMTP_FROM || 'Academia Nexa IA <hola@academia-ia.local>';
const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpSecure,
  ...(smtpUser && smtpPass ? { auth: { user: smtpUser, pass: smtpPass } } : {}),
});

function wrapHtmlEmail(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">
          <tr>
            <td style="background:#1e1b4b;padding:24px 32px;color:#ffffff;">
              <p style="margin:0;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#34d399;font-weight:700;">Academia Nexa IA</p>
              <h1 style="margin:8px 0 0;font-size:20px;font-weight:700;color:#ffffff;">${safeTitle}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.65;color:#334155;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background:#f1f5f9;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
              Academia Nexa IA · Formación Online en Inteligencia Artificial Aplicada<br />
              Si necesitas ayuda escribe a <a href="mailto:soporte@academianexaia.es" style="color:#4f46e5;">soporte@academianexaia.es</a>.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function isAutomationEnabled(type: EmailType): Promise<boolean> {
  if (type === 'PASSWORD_RESET' || type === 'CONTACT' || type === 'PURCHASE_CONFIRMATION') {
    return true;
  }
  const setting = await prisma.automationSetting.findUnique({ where: { key: type } });
  return setting ? setting.enabled : true;
}

async function sendAndLogEmail(params: {
  recipientName: string;
  recipientEmail: string;
  type: EmailType;
  subject: string;
  html: string;
  attachments?: Array<{ filename: string; content: Buffer; contentType: string }>;
  skipIfDisabled?: boolean;
}) {
  if (params.skipIfDisabled) {
    const enabled = await isAutomationEnabled(params.type);
    if (!enabled) {
      return;
    }
  }

  let status: EmailStatus = 'SENT';
  let errorMessage: string | null = null;

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to: `${params.recipientName} <${params.recipientEmail}>`,
      subject: params.subject,
      html: params.html,
      attachments: params.attachments,
    });
  } catch (err) {
    status = 'FAILED';
    errorMessage = err instanceof Error ? err.message : 'Error desconocido al enviar SMTP';
    console.error('[Mailer] Error enviando correo:', errorMessage);
  }

  await prisma.emailLog.create({
    data: {
      recipientName: params.recipientName,
      recipientEmail: params.recipientEmail,
      type: params.type,
      subject: params.subject,
      status,
      errorMessage,
    },
  });
}

export async function sendWelcomeAndPurchaseEmails(params: {
  recipientName: string;
  recipientEmail: string;
  courseTitle: string;
  orderId: string;
  amountFormatted: string;
}) {
  const welcomeSetting = await prisma.automationSetting.findUnique({ where: { key: 'WELCOME' } });
  const welcomeSubject =
    welcomeSetting?.subject ||
    '¡Bienvenido/a a Academia Nexa IA! Tu acceso al Aula Virtual ya está activo';

  const safeName = escapeHtml(params.recipientName);
  const safeCourse = escapeHtml(params.courseTitle);
  const safeOrderId = escapeHtml(params.orderId);
  const safeAmount = escapeHtml(params.amountFormatted);

  await sendAndLogEmail({
    recipientName: params.recipientName,
    recipientEmail: params.recipientEmail,
    type: 'PURCHASE_CONFIRMATION',
    subject: `Confirmación de matrícula y recibo (${params.amountFormatted}) - Academia Nexa IA`,
    html: wrapHtmlEmail(
      'Confirmación de compra',
      `<p>Hola <strong>${safeName}</strong>,</p>
       <p>Hemos confirmado correctamente tu pago único de <strong>${safeAmount}</strong> (IVA del 21 % incluido: 24,79 € base + 5,20 € IVA).</p>
       <p><strong>Referencia del pedido:</strong> ${safeOrderId}<br/>
       <strong>Curso:</strong> ${safeCourse}</p>
       <p>Tu matrícula ya está activa para siempre.</p>`
    ),
  });

  await sendAndLogEmail({
    recipientName: params.recipientName,
    recipientEmail: params.recipientEmail,
    type: 'WELCOME',
    subject: welcomeSubject,
    skipIfDisabled: true,
    html: wrapHtmlEmail(
      '¡Bienvenido/a al Aula Virtual!',
      `<p>Hola <strong>${safeName}</strong>,</p>
       <p>Ya tienes acceso completo a los <strong>8 módulos en vídeo HD</strong>, los <strong>16 manuales PDF</strong> y los ejercicios prácticos de <strong>${safeCourse}</strong>.</p>
       <p style="margin:24px 0;">
         <a href="${appUrl}/campus" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;">Entrar al Aula Virtual</a>
       </p>
       <p>Al completar los 8 módulos podrás generar y descargar tu Diploma Oficial verificable.</p>`
    ),
  });
}

export async function sendPasswordResetEmail(params: {
  recipientName: string;
  recipientEmail: string;
  resetUrl: string;
}) {
  const safeName = escapeHtml(params.recipientName);
  await sendAndLogEmail({
    recipientName: params.recipientName,
    recipientEmail: params.recipientEmail,
    type: 'PASSWORD_RESET',
    subject: 'Restablece tu contraseña en Academia Nexa IA',
    html: wrapHtmlEmail(
      'Recuperación de contraseña',
      `<p>Hola <strong>${safeName}</strong>,</p>
       <p>Hemos recibido una solicitud para restablecer la contraseña de tu cuenta.</p>
       <p style="margin:24px 0;">
         <a href="${escapeHtml(params.resetUrl)}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;">Crear nueva contraseña</a>
       </p>
       <p>Este enlace caduca en 60 minutos. Si no solicitaste este cambio, puedes ignorar este correo.</p>`
    ),
  });
}

export async function sendDiplomaEmail(params: {
  recipientName: string;
  recipientEmail: string;
  courseTitle: string;
  certificateCode: string;
  verifyUrl: string;
  pdfBuffer: Buffer;
}) {
  const setting = await prisma.automationSetting.findUnique({ where: { key: 'DIPLOMA' } });
  const subject =
    setting?.subject || '¡Enhorabuena! Aquí tienes tu Diploma Oficial de Academia Nexa IA';
  const safeName = escapeHtml(params.recipientName);
  const safeCourse = escapeHtml(params.courseTitle);
  const safeCode = escapeHtml(params.certificateCode);

  await sendAndLogEmail({
    recipientName: params.recipientName,
    recipientEmail: params.recipientEmail,
    type: 'DIPLOMA',
    subject,
    skipIfDisabled: true,
    html: wrapHtmlEmail(
      '¡Enhorabuena por completar el curso!',
      `<p>Hola <strong>${safeName}</strong>,</p>
       <p>Has completado el 100 % de los módulos de <strong>${safeCourse}</strong>.</p>
       <p>Adjuntamos tu <strong>Diploma Oficial en PDF</strong> con el código de verificación único: <code>${safeCode}</code>.</p>
       <p style="margin:24px 0;">
         <a href="${escapeHtml(params.verifyUrl)}" style="display:inline-block;padding:12px 24px;background:#10b981;color:#ffffff;text-decoration:none;border-radius:10px;font-weight:600;">Ver verificación pública</a>
       </p>`
    ),
    attachments: [
      {
        filename: `Diploma-Academia-Nexa-IA-${params.certificateCode}.pdf`,
        content: params.pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
}

export async function sendContactAcknowledgementEmail(params: {
  recipientName: string;
  recipientEmail: string;
  message: string;
}) {
  await sendAndLogEmail({
    recipientName: params.recipientName,
    recipientEmail: params.recipientEmail,
    type: 'CONTACT',
    subject: 'Hemos recibido tu consulta - Academia Nexa IA',
    html: wrapHtmlEmail(
      'Consulta recibida',
      `<p>Hola <strong>${escapeHtml(params.recipientName)}</strong>,</p>
       <p>Gracias por ponerte en contacto con Academia Nexa IA. Nuestro equipo responderá a tu consulta en menos de 24 horas laborables.</p>
       <blockquote style="margin:16px 0;padding:12px 16px;background:#f8fafc;border-left:4px solid #4f46e5;color:#475569;">${escapeHtml(params.message)}</blockquote>`
    ),
  });
}
