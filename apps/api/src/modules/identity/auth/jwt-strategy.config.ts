import type { StrategyOptionsWithoutRequest } from 'passport-jwt'
import { JWT_ALGORITHM } from '@common/jwt'
import { readBearerToken } from './auth.utils'

export function getJwtStrategyConfig(secret: string): StrategyOptionsWithoutRequest {
  return {
    jwtFromRequest: readBearerToken,
    secretOrKey: secret,
    algorithms: [JWT_ALGORITHM],
    ignoreExpiration: false,
  }
}
