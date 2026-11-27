import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, 'El nombre completo debe tener al menos 2 caracteres'),
    currentPassword: z.string().optional(),
    newPassword: z
      .string()
      .min(8, 'La nueva contraseña debe tener al menos 8 caracteres')
      .optional()
      .or(z.literal('')),
  })
  .refine(
    (data) => {
      if (data.newPassword && data.newPassword.length > 0) {
        return Boolean(data.currentPassword && data.currentPassword.length > 0);
      }
      return true;
    },
    {
      message: 'Introduce tu contraseña actual para poder cambiarla',
      path: ['currentPassword'],
    }
  );

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
