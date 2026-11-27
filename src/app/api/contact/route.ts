import { NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { sendContactAcknowledgementEmail } from '@/lib/mailer';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Introduce tu nombre completo'),
  email: z.string().trim().email('Introduce un correo electrónico válido'),
  message: z.string().trim().min(10, 'Cuéntanos brevemente tu consulta (mínimo 10 caracteres)'),
});

export async function POST(request: Request) {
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

    return NextResponse.json({ id: contact.id, message: 'Consulta enviada correctamente' }, { status: 201 });
  } catch (err) {
    console.error('[Contact] Error:', err);
    return NextResponse.json({ error: 'No se pudo enviar la consulta' }, { status: 500 });
  }
}

