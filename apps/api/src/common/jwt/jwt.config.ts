import type { JwtModuleOptions } from '@nestjs/jwt'
import { ACCESS_TOKEN_TTL, JWT_ALGORITHM } from './jwt.constants'

export function getJwtConfig(secret: string): JwtModuleOptions {
  return {
    secret,
    signOptions: { expiresIn: ACCESS_TOKEN_TTL, algorithm: JWT_ALGORITHM },
    verifyOptions: { algorithms: [JWT_ALGORITHM] },
  }
}
