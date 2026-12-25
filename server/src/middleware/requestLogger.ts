import crypto from 'node:crypto'
import type { NextFunction, Request, Response } from 'express'

// Middleware to log incoming requests and their responses
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const requestId = crypto.randomUUID()

  res.setHeader('X-Request-ID', requestId)
  const start = Date.now()

  res.on('finish', () => {
    const duration = Date.now() - start

    const log = {
      timestamp: new Date().toISOString(),
      requestId,
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: duration,
    }
    console.log(JSON.stringify(log))
  })
  next()
}
