import {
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
import { beforeEach, describe, expect, test, vi } from 'vitest'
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

  test('answers a NestJS error without a code of its own as INTERNAL', () => {
    const reply = answerTo(new ImATeapotException('short and stout'))

    expect(reply).toHaveBeenCalledWith(
      {},
      { error: { code: 'INTERNAL', message: expect.any(String) } },
      500,
    )
    expect(JSON.stringify(reply.mock.calls)).not.toContain('short and stout')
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
