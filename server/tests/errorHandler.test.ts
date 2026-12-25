import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { NextFunction, Request, Response } from 'express'
import { errorHandler } from '../src/middleware/errorHandler.js'
import { z } from 'zod'

function createMockResponse() {
  let statusCode = 0
  let body: unknown = null
  const res = {
    status(code: number) {
      statusCode = code
      return this
    },
    json(payload: unknown) {
      body = payload
      return this
    },
  } as unknown as Response

  return { res, getStatus: () => statusCode, getBody: () => body }
}

describe('errorHandler', () => {
  it('returns 413 PAYLOAD_TOO_LARGE for oversized JSON bodies', () => {
    const { res, getStatus, getBody } = createMockResponse()
    errorHandler(
      { type: 'entity.too.large', status: 413 },
      {} as Request,
      res,
      (() => {}) as NextFunction,
    )

    assert.equal(getStatus(), 413)
    assert.deepEqual(getBody(), {
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request payload exceeds 100kb limit',
      },
    })
  })

  it('returns 400 INVALID_JSON for malformed JSON', () => {
    const { res, getStatus, getBody } = createMockResponse()
    errorHandler(
      Object.assign(new SyntaxError('Unexpected token in JSON'), {
        status: 400,
      }),
      {} as Request,
      res,
      (() => {}) as NextFunction,
    )

    assert.equal(getStatus(), 400)
    assert.deepEqual(getBody(), {
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON body',
      },
    })
  })

  it('returns 400 VALIDATION_ERROR for Zod validation errors', () => {
    const { res, getStatus, getBody } = createMockResponse()
    const result = z.string().safeParse(123)
    assert.ok(!result.success, 'Expected validation to fail')
    errorHandler(result.error, {} as Request, res, (() => {}) as NextFunction)

    assert.equal(getStatus(), 400)
    assert.deepEqual(getBody(), {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: result.error.issues,
      },
    })
  })

  it('returns 409 CONFLICT for postgres Resource already existing', async () => {
    const { res, getStatus, getBody } = createMockResponse()

    errorHandler(
      { code: '23505' },
      {} as Request,
      res,
      (() => {}) as NextFunction,
    )

    assert.equal(getStatus(), 409)
    assert.deepEqual(getBody(), {
      error: { message: 'Resource already exists', code: 'CONFLICT' },
    })
  })

  it('returns 409 CONFLICT for postgres Referenced resource does not exist or is in use', async () => {
    const { res, getStatus, getBody } = createMockResponse()

    errorHandler(
      { code: '23503' },
      {} as Request,
      res,
      (() => {}) as NextFunction,
    )

    assert.equal(getStatus(), 409)
    assert.deepEqual(getBody(), {
      error: {
        message: 'Referenced resource does not exist or is in use',
        code: 'CONFLICT',
      },
    })
  })

  it('returns 400 CONFLICT for postgres Invalid input syntax', async () => {
    const { res, getStatus, getBody } = createMockResponse()

    errorHandler(
      { code: '22P02' },
      {} as Request,
      res,
      (() => {}) as NextFunction,
    )

    assert.equal(getStatus(), 400)
    assert.deepEqual(getBody(), {
      error: {
        code: 'INVALID_INPUT',
        message: 'Invalid input syntax',
      },
    })
  })

  it('returns 500 INTERNAL_SERVER_ERROR for unknown errors', async () => {
    const { res, getStatus, getBody } = createMockResponse()
    errorHandler(
      new Error('Unknown error'),
      {} as Request,
      res,
      (() => {}) as NextFunction,
    )

    assert.equal(getStatus(), 500)
    assert.deepEqual(getBody(), {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error',
      },
    })
  })
})
