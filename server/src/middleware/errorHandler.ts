import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import type { ApiErrorResponse } from '@cv-tailor/shared'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  const payload: ApiErrorResponse = {
    error:
      details !== undefined ? { code, message, details } : { code, message },
  }
  res.status(status).json(payload)
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  // Body too large ( express.json 100kb limit)
  if (
    isRecord(err) &&
    (err.type === 'entity.too.large' || err.status === 413)
  ) {
    return sendError(
      res,
      413,
      'PAYLOAD_TOO_LARGE',
      'Request payload exceeds 100kb limit',
    )
  }

  // Malformed JSON (err instanceof SyntaxError && isRecord(err) && err.status === 400)
  if (err instanceof SyntaxError && isRecord(err) && err.status === 400) {
    return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON body')
  }

  // Zod validation error (err instanceof ZodError)
  if (err instanceof ZodError) {
    return sendError(
      res,
      400,
      'VALIDATION_ERROR',
      'Validation failed',
      err.issues,
    )
  }

  // Postgres errors
  if (isRecord(err) && typeof err.code === 'string') {
    switch (err.code) {
      case '23505': // unique violation
        return sendError(res, 409, 'CONFLICT', 'Resource already exists')
      case '23503': // foreign key violation
        return sendError(
          res,
          409,
          'CONFLICT',
          'Referenced resource does not exist or is in use',
        )
      case '22P02': // invalid_text_representation
        return sendError(res, 400, 'INVALID_INPUT', 'Invalid input syntax')
    }
  }
  // Fallback for unexpected errors
  console.error(err)
  return sendError(res, 500, 'INTERNAL_ERROR', 'Internal server error')
}
