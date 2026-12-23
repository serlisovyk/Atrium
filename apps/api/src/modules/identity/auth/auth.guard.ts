import {
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import { UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { toBearerToken, verifyAccessToken } from './auth.utils'
import {
  HTTP_CONTEXT_TYPE,
  IS_OPTIONAL_AUTH_KEY,
  IS_PUBLIC_KEY,
} from './auth.constants'
import type { AuthRequest, AuthUser } from './auth.types'
import { DeletedUsersService } from './deleted-users'

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly deletedUsersService: DeletedUsersService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== HTTP_CONTEXT_TYPE) return true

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
    const token = toBearerToken(headers.authorization)

    if (!token) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return token
  }

  private async readUser(token: string): Promise<AuthUser> {
    const user = await verifyAccessToken(this.jwtService, token)

    const isDeleted = await this.deletedUsersService.isKnown(user.id)

    if (isDeleted) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return user
  }
}
