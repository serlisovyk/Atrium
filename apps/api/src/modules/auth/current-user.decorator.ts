import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import { getCurrentUser } from './auth.utils'
import type { AuthRequest } from './auth.types'

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    getCurrentUser(context.switchToHttp().getRequest<AuthRequest>()),
)
