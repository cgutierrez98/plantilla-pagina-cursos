import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendContactAcknowledgementEmail } from '@/lib/mailer';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { contactSchema } from '@/schemas/course';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`contact:${ip}`, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const body = await request.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Formulario inválido' },
        { status: 400 }
      );
    }

    const contact = await prisma.contactMessage.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        message: parsed.data.message,
      },
    });

    await sendContactAcknowledgementEmail({
      recipientName: contact.name,
      recipientEmail: contact.email,
      message: contact.message,
    });

    return NextResponse.json(
      { id: contact.id, message: 'Consulta enviada correctamente' },
      { status: 201 }
    );
  } catch (err) {
    console.error('[Contact] Error:', err);
    return NextResponse.json({ error: 'No se pudo enviar la consulta' }, { status: 500 });
  }
}
