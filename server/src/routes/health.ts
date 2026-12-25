import { Router } from 'express'
import { HealthResponseSchema, type HealthResponse } from '@cv-tailor/shared'
import { checkDbConnection } from '../db/pool.js'

export const healthRouter = Router()

healthRouter.get('/', async (_req, res) => {
  const dbConnected = await checkDbConnection()

  const payload: HealthResponse = HealthResponseSchema.parse({
    status: dbConnected ? 'ok' : 'error',
    db: dbConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  })

  res.status(dbConnected ? 200 : 503).json(payload)
})
