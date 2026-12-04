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
import { INTERNAL_ERROR_RESPONSE, STATUS_TO_ERROR_CODE } from './errors.constants'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name)

  constructor(private readonly httpAdapter: Pick<HttpServer, 'reply'>) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<unknown>()

    if (exception instanceof HttpException) {
      const status = exception.getStatus()
      const code = STATUS_TO_ERROR_CODE[status]

      if (code) {
        const body: ErrorResponse = { error: { code, message: exception.message } }

        this.httpAdapter.reply(response, body, status)

        return
      }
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
