import { describe, expect, it } from 'vitest';
import { registerSchema, forgotPasswordSchema, resetPasswordSchema } from '@/schemas/auth';
import { checkoutSchema, sandboxConfirmSchema } from '@/schemas/checkout';
import {
  contactSchema,
  createModuleSchema,
  progressSchema,
  updateModuleSchema,
} from '@/schemas/course';
import { updateProfileSchema } from '@/schemas/profile';

describe('Zod Schemas', () => {
  it('valida el registro de alumnos con contraseña segura', () => {
    const ok = registerSchema.safeParse({
      name: '  Ana Gómez  ',
      email: 'ana@correo.es',
      password: 'Password123!',
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.name).toBe('Ana Gómez');
    }

    const shortPass = registerSchema.safeParse({
      name: 'Ana',
      email: 'ana@correo.es',
      password: '123',
    });
    expect(shortPass.success).toBe(false);
  });

  it('valida forgotPassword y resetPassword', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'invalido' }).success).toBe(false);
    expect(forgotPasswordSchema.safeParse({ email: 'user@academia.es' }).success).toBe(true);

    expect(resetPasswordSchema.safeParse({ token: 'abc', password: 'Password123!' }).success).toBe(
      false
    );
    expect(
      resetPasswordSchema.safeParse({ token: '0123456789abcdef', password: 'Password123!' }).success
    ).toBe(true);
  });

  it('valida checkout y sandboxConfirm', () => {
    expect(checkoutSchema.safeParse({}).success).toBe(true);
    expect(
      checkoutSchema.safeParse({
        name: 'Carlos',
        email: 'carlos@correo.es',
        password: 'Password123!',
        courseSlug: 'ia-generativa-profesional',
      }).success
    ).toBe(true);
    expect(sandboxConfirmSchema.safeParse({ orderId: '' }).success).toBe(false);
    expect(sandboxConfirmSchema.safeParse({ orderId: 'ord_123' }).success).toBe(true);
  });

  it('valida creación/edición de módulos, progreso y contacto', () => {
    expect(
      createModuleSchema.safeParse({
        title: 'Prompting Avanzado',
        duration: '28:15',
        summary: 'Resumen del módulo de prompting.',
        description: 'Descripción detallada con casos prácticos reales.',
        exerciseTitle: 'Prompt Maestro',
        exerciseInstructions: 'Construye un prompt en 5 bloques.',
      }).success
    ).toBe(true);

    expect(updateModuleSchema.safeParse({ published: false }).success).toBe(true);
    expect(progressSchema.safeParse({ moduleId: 'mod_1', completed: true }).success).toBe(true);
    expect(
      contactSchema.safeParse({
        name: 'Lucía',
        email: 'lucia@empresa.es',
        message: 'Corto',
      }).success
    ).toBe(false);
  });

  it('valida actualización de perfil exigiendo contraseña actual si se cambia la contraseña', () => {
    expect(updateProfileSchema.safeParse({ name: 'Carlos Mendoza' }).success).toBe(true);
    expect(
      updateProfileSchema.safeParse({
        name: 'Carlos Mendoza',
        newPassword: 'NewPassword123!',
      }).success
    ).toBe(false);
    expect(
      updateProfileSchema.safeParse({
        name: 'Carlos Mendoza',
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword123!',
      }).success
    ).toBe(true);
  });
});
