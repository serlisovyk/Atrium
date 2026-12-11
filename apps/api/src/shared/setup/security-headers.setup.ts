import type { INestApplication } from '@nestjs/common'
import helmet from 'helmet'

export function setupSecurityHeaders(
  app: INestApplication,
  isProduction: boolean,
): void {
  app.use(helmet({ strictTransportSecurity: isProduction ? undefined : false }))
}
