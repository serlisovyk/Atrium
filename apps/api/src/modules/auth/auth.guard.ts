import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { UNAUTHORIZED_MESSAGE } from '@shared/constants'
import {
  BEARER_TOKEN_PATTERN,
  IS_OPTIONAL_AUTH_KEY,
  IS_PUBLIC_KEY,
} from './auth.constants'
import { accessTokenPayloadSchema } from './auth.schema'
import type { AuthRequest, AuthUser } from './auth.types'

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

    const request = context.switchToHttp().getRequest<AuthRequest>()

    if (isPublic) {
      await this.readOptionalUser(context, request)

      return true
    }

    const token = this.readBearerToken(request)

    request.user = await this.readUser(token)

    return true
  }

  private async readOptionalUser(context: ExecutionContext, request: AuthRequest) {
    const isOptional = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_OPTIONAL_AUTH_KEY,
      [context.getHandler(), context.getClass()],
    )

    if (!isOptional) return

    try {
      request.user = await this.readUser(this.readBearerToken(request))
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error
    }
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

  private async readUser(token: string): Promise<AuthUser> {
    try {
      const payload = await this.jwtService.verifyAsync<object>(token)

      const { sub, sid } = accessTokenPayloadSchema.parse(payload)

      return { id: sub, sessionId: sid }
    } catch {
      throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)
    }
  }
}
