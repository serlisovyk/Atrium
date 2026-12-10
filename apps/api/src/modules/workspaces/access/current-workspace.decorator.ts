import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { WorkspaceRequest } from './workspace-access.types'
import { getCurrentWorkspace } from './workspace-access.utils'

export const CurrentWorkspace = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    getCurrentWorkspace(context.switchToHttp().getRequest<WorkspaceRequest>()),
)
