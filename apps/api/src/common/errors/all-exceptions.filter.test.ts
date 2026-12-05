import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ImATeapotException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
  type HttpException,
} from '@nestjs/common'
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host'
import { ZodValidationException } from 'nestjs-zod'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { z } from 'zod'
import { AllExceptionsFilter } from './all-exceptions.filter'

const logError = vi
  .spyOn(Logger.prototype, 'error')
  .mockImplementation(() => undefined)

function answerTo(exception: unknown) {
  const reply = vi.fn()

  const filter = new AllExceptionsFilter({ reply })

  filter.catch(exception, new ExecutionContextHost([{}, {}]))

  return reply
}

beforeEach(() => {
  logError.mockClear()
})

const MAPPED_EXCEPTIONS: [HttpException, number, string][] = [
  [new BadRequestException('Invalid request data'), 400, 'VALIDATION_FAILED'],
  [new UnauthorizedException('Unauthorized'), 401, 'UNAUTHORIZED'],
  [new NotFoundException('Task not found'), 404, 'NOT_FOUND'],
  [new ConflictException('Email is taken'), 409, 'CONFLICT'],
  [new ServiceUnavailableException('Try later'), 503, 'SERVICE_UNAVAILABLE'],
]

describe('AllExceptionsFilter', () => {
  test.each(MAPPED_EXCEPTIONS)('maps %s to its code', (exception, status, code) => {
    expect(answerTo(exception)).toHaveBeenCalledWith(
      {},
      { error: { code, message: exception.message } },
      status,
    )
    expect(logError).not.toHaveBeenCalled()
  })

  test('answers a failed validation with the first message of every field', () => {
    const result = z
      .object({ email: z.email(), profile: z.object({ name: z.string().min(1) }) })
      .safeParse({ email: 'nope', profile: { name: '' } })
    const exception = new ZodValidationException(result.error)

    expect(answerTo(exception)).toHaveBeenCalledWith(
      {},
      {
        error: {
          code: 'VALIDATION_FAILED',
          message: exception.message,
          details: {
            email: 'Invalid email address',
            'profile.name': 'Too small: expected string to have >=1 characters',
          },
        },
      },
      400,
    )
  })

  test('leaves the details out when a validation failure names no field', () => {
    const result = z.object({}).safeParse(undefined)
    const exception = new ZodValidationException(result.error)

    expect(answerTo(exception)).toHaveBeenCalledWith(
      {},
      { error: { code: 'VALIDATION_FAILED', message: exception.message } },
      400,
    )
  })

  test('passes on the details of an exception that carries them', () => {
    const details = { email: 'Email is already taken' }
    const exception = new ConflictException({ message: 'Email is taken', details })

    expect(answerTo(exception)).toHaveBeenCalledWith(
      {},
      { error: { code: 'CONFLICT', message: 'Email is taken', details } },
      409,
    )
  })

  test('answers a client error without a code of its own with its status', () => {
    const reply = answerTo(new ImATeapotException('short and stout'))

    expect(reply).toHaveBeenCalledWith(
      {},
      { error: { code: 'BAD_REQUEST', message: 'short and stout' } },
      418,
    )
    expect(logError).not.toHaveBeenCalled()
  })

  test('answers an exposed client error of the body parser with its status', () => {
    const exception = Object.assign(new Error('request entity too large'), {
      status: 413,
      expose: true,
    })

    expect(answerTo(exception)).toHaveBeenCalledWith(
      {},
      { error: { code: 'BAD_REQUEST', message: 'request entity too large' } },
      413,
    )
    expect(logError).not.toHaveBeenCalled()
  })

  test('answers a server error without a code of its own as INTERNAL', () => {
    const reply = answerTo(new BadGatewayException('upstream at s3cret-host'))

    expect(reply).toHaveBeenCalledWith(
      {},
      { error: { code: 'INTERNAL', message: expect.any(String) } },
      500,
    )
    expect(JSON.stringify(reply.mock.calls)).not.toContain('s3cret-host')
  })

  test('answers a thrown value that is not an error as INTERNAL', () => {
    expect(answerTo('boom')).toHaveBeenCalledWith(
      {},
      { error: { code: 'INTERNAL', message: expect.any(String) } },
      500,
    )
  })

  test('logs an unexpected error with its stack', () => {
    const exception = new Error('pool exploded')

    answerTo(exception)

    expect(logError).toHaveBeenCalledWith(exception, exception.stack)
  })
})
