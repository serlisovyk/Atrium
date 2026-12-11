import type { INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import cookieParser from 'cookie-parser'
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod'
import { getEnv, type AppEnv } from '@common/config'
import { AllExceptionsFilter } from '@common/errors'
import { requestContextMiddleware } from '@common/request-context'
import { API_PREFIX } from '@shared/constants'
import { setupSecurityHeaders } from './security-headers.setup'
import { setupSwagger } from './swagger.setup'

export function setupApp(app: INestApplication): ConfigService<AppEnv, true> {
  const configService = app.get<ConfigService<AppEnv, true>>(ConfigService)

  setupSecurityHeaders(app, getEnv(configService, 'app.isProduction'))

  app.enableShutdownHooks()

  app.setGlobalPrefix(API_PREFIX)

  app.use(cookieParser())

  app.use(requestContextMiddleware)

  app.useGlobalFilters(new AllExceptionsFilter(app.getHttpAdapter()))

  app.useGlobalPipes(new ZodValidationPipe())

  app.useGlobalInterceptors(new ZodSerializerInterceptor(app.get(Reflector)))

  setupSwagger(app)

  return configService
}
