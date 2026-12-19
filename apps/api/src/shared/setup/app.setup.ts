import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import cookieParser from 'cookie-parser'
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod'
import { getEnv, type AppEnv } from '@common/config'
import { AllExceptionsFilter } from '@common/errors'
import { API_PREFIX } from '@shared/constants'
import { requestContextMiddleware } from '@shared/request-context'
import { setupSecurityHeaders } from './security-headers.setup'
import { setupSwagger } from './swagger.setup'
import { setupTrustProxy } from './trust-proxy.setup'

export function setupApp(app: NestExpressApplication): ConfigService<AppEnv, true> {
  const configService = app.get<ConfigService<AppEnv, true>>(ConfigService)

  setupTrustProxy(app, getEnv(configService, 'app.trustedProxies'))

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
