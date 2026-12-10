import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { AuthRequest } from './auth.types'

export const OptionalUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>().user,
)
