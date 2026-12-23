import { Injectable, UnauthorizedException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PassportStrategy } from '@nestjs/passport'
import { Strategy } from 'passport-jwt'
import { UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { getEnv, type AppEnv } from '@common/config'
import { toAccessTokenClaims } from './auth.utils'
import { getJwtStrategyConfig } from './jwt-strategy.config'
import { JWT_STRATEGY } from './auth.constants'
import type { AuthUser } from './auth.types'
import { DeletedUsersService } from './deleted-users'

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, JWT_STRATEGY) {
  constructor(
    configService: ConfigService<AppEnv, true>,
    private readonly deletedUsersService: DeletedUsersService,
  ) {
    super(getJwtStrategyConfig(getEnv(configService, 'auth.jwtAccessSecret')))
  }

  async validate(payload: unknown): Promise<AuthUser> {
    const { user } = toAccessTokenClaims(payload)

    const isDeleted = await this.deletedUsersService.isKnown(user.id)

    if (isDeleted) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return user
  }
}
