import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { UNAUTHORIZED_MESSAGE } from '@shared/constants'
import { BEARER_TOKEN_PATTERN, IS_PUBLIC_KEY } from './auth.constants'
import { accessTokenPayloadSchema } from './auth.schema'
import type { AuthRequest } from './auth.types'

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (isPublic) return true

    const request = context.switchToHttp().getRequest<AuthRequest>()

    const token = this.readBearerToken(request)

    const id = await this.readUserId(token)

    request.user = { id }

    return true
  }

  private readBearerToken({ headers }: AuthRequest): string {
    const { authorization } = headers

    const token =
      typeof authorization === 'string'
        ? BEARER_TOKEN_PATTERN.exec(authorization)?.[1]
        : undefined

    if (!token) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return token
  }

  private async readUserId(token: string): Promise<string> {
    try {
      const payload = await this.jwtService.verifyAsync<object>(token)

      return accessTokenPayloadSchema.parse(payload).sub
    } catch {
      throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
    }
  }
}
