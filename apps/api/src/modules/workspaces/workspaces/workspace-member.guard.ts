import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { workspaceParamsSchema, type WorkspaceRole } from '@atrium/shared'
import { getCurrentUser } from '@modules/identity/auth'
import { PrismaService } from '@common/prisma'
import {
  WORKSPACE_FORBIDDEN_MESSAGE,
  WORKSPACE_NOT_FOUND_MESSAGE,
  WORKSPACE_ROLES_KEY,
  WORKSPACE_SELECT,
} from './workspaces.constants'
import type { WorkspaceRequest } from './workspaces.types'

@Injectable()
export class WorkspaceMemberGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<WorkspaceRequest>()

    const { id: userId } = getCurrentUser(request)

    const params = workspaceParamsSchema.safeParse(request.params)

    if (!params.success) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

    const membership = await this.prisma.membership.findFirst({
      where: { userId, workspace: { slug: params.data.slug } },
      select: { role: true, workspace: { select: WORKSPACE_SELECT } },
    })

    if (!membership) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

    const allowedRoles = this.reflector.getAllAndOverride<WorkspaceRole[]>(
      WORKSPACE_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    )

    const isRoleAllowed =
      allowedRoles.length === 0 || allowedRoles.includes(membership.role)

    if (!isRoleAllowed) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    request.workspace = membership

    return true
  }
}
