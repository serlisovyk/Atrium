import {
  Injectable,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { AuthGuard } from '@nestjs/passport'
import { UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import {
  HTTP_CONTEXT_TYPE,
  IS_OPTIONAL_AUTH_KEY,
  IS_PUBLIC_KEY,
  JWT_STRATEGY,
  PASSPORT_AUTHENTICATE_OPTIONS,
} from './auth.constants'

@Injectable()
export class JwtAuthGuard extends AuthGuard(JWT_STRATEGY) {
  constructor(private readonly reflector: Reflector) {
    super()
  }

  override canActivate(context: ExecutionContext) {
    if (context.getType() !== HTTP_CONTEXT_TYPE) return true

    if (!this.isMarked(IS_PUBLIC_KEY, context)) return super.canActivate(context)

    if (!this.isMarked(IS_OPTIONAL_AUTH_KEY, context)) return true

    return this.admitWithOptionalUser(context)
  }

  override getAuthenticateOptions() {
    return PASSPORT_AUTHENTICATE_OPTIONS
  }

  override handleRequest<TUser>(error: Error | null, user: TUser | false): TUser {
    if (error) throw error

    if (!user) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    return user
  }

  private async admitWithOptionalUser(context: ExecutionContext) {
    try {
      await super.canActivate(context)
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error
    }

    return true
  }

  private isMarked(key: string, context: ExecutionContext) {
    const mark = this.reflector.getAllAndOverride<boolean | undefined>(key, [
      context.getHandler(),
      context.getClass(),
    ])

    return Boolean(mark)
  }
}
