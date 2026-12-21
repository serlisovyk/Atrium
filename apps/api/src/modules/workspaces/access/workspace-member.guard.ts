import {
  Injectable,
  NotFoundException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { workspaceParamsSchema, type WorkspaceRole } from '@atrium/shared'
import { getCurrentUser } from '@modules/identity/auth'
import { WorkspaceAccessService } from './workspace-access.service'
import {
  WORKSPACE_NOT_FOUND_MESSAGE,
  WORKSPACE_ROLES_KEY,
} from './workspace-access.constants'
import type { WorkspaceRequest } from './workspace-access.types'

@Injectable()
export class WorkspaceMemberGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<WorkspaceRequest>()

    const { id: userId } = getCurrentUser(request)

    const params = workspaceParamsSchema.safeParse(request.params)

    if (!params.success) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

    const allowedRoles = this.reflector.getAllAndOverride<WorkspaceRole[]>(
      WORKSPACE_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    )

    request.workspace = await this.workspaceAccessService.resolveMember(
      userId,
      params.data.slug,
      allowedRoles,
    )

    return true
  }
}
