import { createParamDecorator, type ExecutionContext } from '@nestjs/common'
import type { WorkspaceRequest } from './workspaces.types'
import { getCurrentWorkspace } from './workspaces.utils'

export const CurrentWorkspace = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    getCurrentWorkspace(context.switchToHttp().getRequest<WorkspaceRequest>()),
)
