import { z } from 'zod';

export const createModuleSchema = z.object({
  title: z.string().trim().min(3, 'Título demasiado corto'),
  duration: z.string().trim().min(3, 'Duración requerida (ej. 25:00)'),
  summary: z.string().trim().min(5, 'Resumen requerido'),
  description: z.string().trim().min(10, 'Descripción requerida'),
  keyTakeaways: z.array(z.string().trim().min(1)).default([]),
  exerciseTitle: z.string().trim().min(3, 'Título del ejercicio requerido'),
  exerciseInstructions: z.string().trim().min(5, 'Instrucciones del ejercicio requeridas'),
  toolBadge: z.string().trim().optional(),
  published: z.boolean().optional(),
});

export const updateModuleSchema = z.object({
  title: z.string().trim().min(3).optional(),
  duration: z.string().trim().min(3).optional(),
  summary: z.string().trim().min(5).optional(),
  description: z.string().trim().min(10).optional(),
  keyTakeaways: z.array(z.string().trim().min(1)).optional(),
  exerciseTitle: z.string().trim().min(3).optional(),
  exerciseInstructions: z.string().trim().min(5).optional(),
  toolBadge: z.string().trim().optional(),
  published: z.boolean().optional(),
  videoKey: z.string().trim().min(1).optional(),
  videoFilename: z.string().trim().min(1).optional(),
});

export const progressSchema = z.object({
  moduleId: z.string().min(1),
  completed: z.boolean(),
});

export const videoWatchSchema = z.object({
  moduleId: z.string().min(1),
  currentTime: z.number().min(0),
  duration: z.number().positive(),
  ended: z.boolean().optional(),
});

export const automationUpdateSchema = z.object({
  enabled: z.boolean().optional(),
  subject: z.string().trim().min(3).optional(),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Introduce tu nombre completo'),
  email: z.string().trim().email('Introduce un correo electrónico válido'),
  message: z.string().trim().min(10, 'Cuéntanos brevemente tu consulta (mínimo 10 caracteres)'),
});

export const contactReadSchema = z.object({
  read: z.boolean(),
});

export type CreateModuleInput = z.infer<typeof createModuleSchema>;
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>;
export type ProgressInput = z.infer<typeof progressSchema>;
export type ContactInput = z.infer<typeof contactSchema>;
