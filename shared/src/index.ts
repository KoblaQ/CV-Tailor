import { z } from 'zod'

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'error']),
  db: z.enum(['connected', 'disconnected']),
  timestamp: z.string(),
})

export type HealthResponse = z.infer<typeof HealthResponseSchema>

export const ApiErrorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
})

export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>
