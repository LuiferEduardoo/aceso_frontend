import { z } from 'zod'
import { optionalNumber, optionalText } from '@/shared/lib/forms'

export const titleSchema = z.string().trim().min(1, 'Escribe tu propósito').max(200, 'Usa como máximo 200 caracteres')

export const resolutionSchema = z
  .object({
    title: titleSchema,
    notes: optionalText,
    target_value: optionalNumber(z.number().positive('Debe ser mayor que 0')),
    unit: optionalText.pipe(z.string().max(30, 'Usa como máximo 30 caracteres').optional()),
  })
  .refine((v) => v.unit === undefined || v.target_value !== undefined, {
    path: ['target_value'],
    message: 'Indica la meta de esa unidad',
  })
