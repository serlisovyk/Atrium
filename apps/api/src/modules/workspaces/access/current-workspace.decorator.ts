import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import { getCurrentWorkspace } from './workspace-access.utils'
import type { WorkspaceRequest } from './workspace-access.types'

export const CurrentWorkspace = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    getCurrentWorkspace(context.switchToHttp().getRequest<WorkspaceRequest>()),
)
