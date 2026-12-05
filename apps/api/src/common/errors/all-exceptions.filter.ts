import {
  Catch,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
  type HttpServer,
} from '@nestjs/common'
import type { ErrorResponse } from '@atrium/shared'
import { INTERNAL_ERROR_RESPONSE } from './errors.constants'
import {
  toErrorCode,
  toErrorDetails,
  toExceptionCode,
  toHttpError,
} from './errors.utils'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  constructor(private readonly httpAdapter: Pick<HttpServer, 'reply'>) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<unknown>()

    const httpError = toHttpError(exception)

    const statusCode = httpError && toErrorCode(httpError.status)

    const code = statusCode && (toExceptionCode(exception) ?? statusCode)

    if (httpError && code) {
      const details = toErrorDetails(exception)

      const body: ErrorResponse = {
        error: { code, message: httpError.message, details },
      }

      this.httpAdapter.reply(response, body, httpError.status)

      return
    }

    this.reportUnexpected(exception)
    this.httpAdapter.reply(
      response,
      INTERNAL_ERROR_RESPONSE,
      HttpStatus.INTERNAL_SERVER_ERROR,
    )
  }

  private reportUnexpected(exception: unknown): void {
    const stack = exception instanceof Error ? exception.stack : undefined

    this.logger.error(exception, stack)
  }
}
