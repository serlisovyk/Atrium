import {
  BadRequestException,
  ConflictException,
  ImATeapotException,
  UnauthorizedException,
} from '@nestjs/common'
import { ZodValidationException } from 'nestjs-zod'
import { describe, expect, test } from 'vitest'
import { z } from 'zod'
import {
  toErrorCode,
  toErrorDetails,
  toExceptionCode,
  toHttpError,
} from '@common/errors/errors.utils'

const MAPPED_STATUSES: [number, string][] = [
  [400, 'VALIDATION_FAILED'],
  [401, 'UNAUTHORIZED'],
  [404, 'NOT_FOUND'],
  [409, 'CONFLICT'],
  [429, 'TOO_MANY_REQUESTS'],
  [503, 'SERVICE_UNAVAILABLE'],
]

describe('toHttpError', () => {
  test('takes the status and the message of an HTTP exception', () => {
    expect(toHttpError(new ConflictException('Email is taken'))).toEqual({
      status: 409,
      message: 'Email is taken',
    })
  })

  test('takes an exposed client error of the body parser', () => {
    const exception = Object.assign(new Error('request entity too large'), {
      status: 413,
      expose: true,
    })

    expect(toHttpError(exception)).toEqual({
      status: 413,
      message: 'request entity too large',
    })
  })

  test('ignores an error that is not exposed', () => {
    const exception = Object.assign(new Error('hidden'), { status: 500 })

    expect(toHttpError(exception)).toBeUndefined()
  })

  test('ignores a plain error and a value that is not an error', () => {
    expect(toHttpError(new Error('pool exploded'))).toBeUndefined()
    expect(toHttpError('boom')).toBeUndefined()
  })
})

describe('toErrorCode', () => {
  test.each(MAPPED_STATUSES)('maps %i to %s', (status, code) => {
    expect(toErrorCode(status)).toBe(code)
  })

  test('maps a client error without a code of its own to BAD_REQUEST', () => {
    expect(toErrorCode(418)).toBe('BAD_REQUEST')
    expect(toErrorCode(413)).toBe('BAD_REQUEST')
  })

  test('gives a server error without a code of its own no code', () => {
    expect(toErrorCode(502)).toBeUndefined()
  })
})

describe('toExceptionCode', () => {
  test('takes the code an exception names when it is a known one', () => {
    const exception = new UnauthorizedException({
      message: 'Invalid email or password',
      code: 'INVALID_CREDENTIALS',
    })

    expect(toExceptionCode(exception)).toBe('INVALID_CREDENTIALS')
  })

  test('ignores a code that is not a known one', () => {
    const exception = new UnauthorizedException({ message: 'No', code: 'MADE_UP' })

    expect(toExceptionCode(exception)).toBeUndefined()
  })

  test('has no code for an exception that names none and for other values', () => {
    expect(toExceptionCode(new UnauthorizedException('No'))).toBeUndefined()
    expect(toExceptionCode(new Error('pool exploded'))).toBeUndefined()
    expect(toExceptionCode('boom')).toBeUndefined()
  })
})

describe('toErrorDetails', () => {
  test('names the first message of every invalid field, nested ones by path', () => {
    const result = z
      .object({ email: z.email(), profile: z.object({ name: z.string().min(1) }) })
      .safeParse({ email: 'nope', profile: { name: '' } })

    expect(toErrorDetails(new ZodValidationException(result.error))).toEqual({
      email: 'Invalid email address',
      'profile.name': 'Too small: expected string to have >=1 characters',
    })
  })

  test('leaves the details out when a validation failure names no field', () => {
    const result = z.object({}).safeParse(undefined)

    expect(toErrorDetails(new ZodValidationException(result.error))).toBeUndefined()
  })

  test('passes on the details an exception carries', () => {
    const details = { email: 'Email is already taken' }
    const exception = new ConflictException({ message: 'Email is taken', details })

    expect(toErrorDetails(exception)).toBe(details)
  })

  test('has no details for an exception without them', () => {
    expect(
      toErrorDetails(new BadRequestException('Invalid request data')),
    ).toBeUndefined()
    expect(toErrorDetails(new ImATeapotException('short and stout'))).toBeUndefined()
  })

  test('has no details for a value that is not an HTTP exception', () => {
    expect(toErrorDetails(new Error('pool exploded'))).toBeUndefined()
    expect(toErrorDetails('boom')).toBeUndefined()
  })
})
