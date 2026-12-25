import express from 'express'
import helmet from 'helmet'
import { requestLogger } from './middleware/requestLogger.js'
import { healthRouter } from './routes/health.js'
import { errorHandler } from './middleware/errorHandler.js'

export function createApp() {
  const app = express()

  app.use(helmet())
  app.use(requestLogger)
  app.use(express.json({ limit: '100kb' }))

  app.use('/api/health', healthRouter)

  app.use(errorHandler)

  return app
}
