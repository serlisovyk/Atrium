import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
  type HttpServer,
} from '@nestjs/common'
import type { ErrorResponse } from '@atrium/shared'
import {
  toErrorCode,
  toErrorDetails,
  toExceptionCode,
  toHttpError,
} from './errors.utils'
import { HTTP_HOST_TYPE, INTERNAL_ERROR_RESPONSE } from './errors.constants'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  constructor(private readonly httpAdapter: Pick<HttpServer, 'reply'>) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== HTTP_HOST_TYPE) {
      this.pass(exception)
    }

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

    this.logger.error(exception)
    this.httpAdapter.reply(
      response,
      INTERNAL_ERROR_RESPONSE,
      HttpStatus.INTERNAL_SERVER_ERROR,
    )
  }

  private pass(exception: unknown): never {
    if (!(exception instanceof HttpException)) this.logger.error(exception)

    throw exception
  }
}
