import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { isLiveStripeConfigured, isSandboxCheckoutEnabled, stripe } from '@/lib/stripe';
import { checkoutSchema } from '@/schemas/checkout';
import { calculateVatBreakdown } from '@/services/order.service';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`checkout:${ip}`, { limit: 15, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) return rateLimitResponse(rl.retryAfterSec);

  try {
    const session = await auth();
    const body = await request.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Datos de compra inválidos' },
        { status: 400 }
      );
    }

    const course = parsed.data.courseSlug
      ? await prisma.course.findFirst({
          where: { slug: parsed.data.courseSlug, published: true },
        })
      : await prisma.course.findFirst({
          where: { published: true },
          orderBy: { createdAt: 'asc' },
        });

    if (!course) {
      return NextResponse.json({ error: 'Curso no disponible actualmente' }, { status: 404 });
    }

    let user = session?.user?.id
      ? await prisma.user.findUnique({ where: { id: session.user.id } })
      : null;

    if (!user) {
      const email = parsed.data.email?.toLowerCase();
      if (!email) {
        return NextResponse.json(
          { error: 'Introduce tu correo electrónico para continuar con la compra' },
          { status: 400 }
        );
      }

      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return NextResponse.json(
          {
            error:
              'Ya existe una cuenta registrada con este correo. Inicia sesión primero para asociar la compra de forma segura.',
            code: 'ACCOUNT_EXISTS',
            loginUrl: `/login?callbackUrl=${encodeURIComponent(`/checkout?course=${course.slug}`)}`,
          },
          { status: 409 }
        );
      }

      if (!parsed.data.name || !parsed.data.password) {
        return NextResponse.json(
          {
            error:
              'Introduce tu nombre completo y una contraseña (mín. 8 caracteres) para crear tu cuenta de alumno',
          },
          { status: 400 }
        );
      }

      const passwordHash = await bcrypt.hash(parsed.data.password, 10);
      user = await prisma.user.create({
        data: {
          name: parsed.data.name,
          email,
          passwordHash,
          role: 'STUDENT',
        },
      });
    }

    const existingEnrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId: user.id,
          courseId: course.id,
        },
      },
    });

    if (existingEnrollment) {
      return NextResponse.json(
        {
          error:
            'Esta cuenta ya tiene matrícula activa en el curso. Inicia sesión para entrar al Aula Virtual.',
        },
        { status: 409 }
      );
    }

    const { amountCents, baseAmountCents, vatAmountCents } = calculateVatBreakdown(
      course.priceCents,
      course.vatRate
    );

    const order = await prisma.order.create({
      data: {
        userId: user.id,
        courseId: course.id,
        amountCents,
        baseAmountCents,
        vatAmountCents,
        currency: course.currency,
        status: 'PENDING',
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    if (isLiveStripeConfigured()) {
      const checkoutSession = await stripe.checkout.sessions.create({
        mode: 'payment',
        customer_email: user.email,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: course.currency.toLowerCase(),
              unit_amount: course.priceCents,
              product_data: {
                name: course.title,
                description: 'Acceso completo de por vida (8 módulos, 16 PDFs y Diploma oficial)',
              },
            },
          },
        ],
        metadata: {
          orderId: order.id,
          userId: user.id,
          courseId: course.id,
        },
        success_url: `${appUrl}/checkout/exito?orderId=${order.id}&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${appUrl}/checkout?course=${course.slug}&cancelled=1`,
      });

      await prisma.order.update({
        where: { id: order.id },
        data: { stripeSessionId: checkoutSession.id },
      });

      return NextResponse.json({ url: checkoutSession.url, mode: 'stripe', orderId: order.id });
    }

    if (!isSandboxCheckoutEnabled()) {
      return NextResponse.json(
        { error: 'Stripe no está configurado y el modo sandbox local está desactivado' },
        { status: 500 }
      );
    }

    const sandboxSessionId = `cs_test_local_${order.id}`;
    await prisma.order.update({
      where: { id: order.id },
      data: { stripeSessionId: sandboxSessionId },
    });

    return NextResponse.json({
      url: `/checkout/sandbox/${order.id}`,
      mode: 'sandbox',
      orderId: order.id,
    });
  } catch (err) {
    console.error('[Checkout] Error:', err);
    return NextResponse.json({ error: 'No se pudo iniciar el proceso de pago' }, { status: 500 });
  }
}
