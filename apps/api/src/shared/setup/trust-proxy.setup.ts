import type { NestExpressApplication } from '@nestjs/platform-express'

export function setupTrustProxy(
  app: NestExpressApplication,
  trustedProxies: number,
): void {
  if (trustedProxies === 0) return

  app.set('trust proxy', trustedProxies)
}
