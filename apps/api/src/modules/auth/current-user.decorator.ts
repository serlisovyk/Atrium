import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { AuthRequest } from './auth.types'
import { getCurrentUser } from './auth.utils'

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    getCurrentUser(context.switchToHttp().getRequest<AuthRequest>()),
)
