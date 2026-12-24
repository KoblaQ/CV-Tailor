import { z } from 'zod'

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'error']),
  db: z.enum(['connected', 'disconnected']),
  timestamp: z.string(),
})

export type HealthResponse = z.infer<typeof HealthResponseSchema>
