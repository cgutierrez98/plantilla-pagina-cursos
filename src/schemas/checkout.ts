import { z } from 'zod';

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, 'Introduce tu nombre completo').optional(),
  email: z.string().trim().email('Introduce un correo electrónico válido').optional(),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres').optional(),
  courseSlug: z.string().trim().min(1).optional(),
});

export const sandboxConfirmSchema = z.object({
  orderId: z.string().min(1, 'orderId inválido'),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type SandboxConfirmInput = z.infer<typeof sandboxConfirmSchema>;
