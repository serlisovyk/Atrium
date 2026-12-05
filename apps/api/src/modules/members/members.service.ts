import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  canChangeMemberRole,
  canRemoveMember,
  ERROR_CODE,
  WORKSPACE_ROLE,
  type Member,
  type MembersResponse,
  type UpdateMemberRequest,
} from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import {
  MEMBER_NOT_FOUND_MESSAGE,
  WORKSPACE_FORBIDDEN_MESSAGE,
  type WorkspaceContext,
} from '@modules/workspaces'
import {
  MEMBER_ORDER,
  MEMBER_SELECT,
  OWNER_CANNOT_LEAVE_MESSAGE,
} from './members.constants'
import { toMember } from './members.utils'

@Injectable()
export class MembersService {
  constructor(private readonly prisma: PrismaService) {}

  async list({ workspace }: WorkspaceContext): Promise<MembersResponse> {
    const rows = await this.prisma.membership.findMany({
      where: { workspaceId: workspace.id },
      select: MEMBER_SELECT,
      orderBy: [...MEMBER_ORDER],
    })

    return { members: rows.map(toMember) }
  }

  async changeRole(
    { workspace, role: actorRole }: WorkspaceContext,
    userId: string,
    { role }: UpdateMemberRequest,
  ): Promise<Member> {
    const target = await this.find(workspace.id, userId)

    if (!canChangeMemberRole(actorRole, target.role, role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const { count } = await this.prisma.membership.updateMany({
      where: { userId, workspaceId: workspace.id, role: target.role },
      data: { role },
    })

    if (count === 0) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    return toMember({ ...target, role })
  }

  async remove(
    { workspace, role: actorRole }: WorkspaceContext,
    actorId: string,
    userId: string,
  ): Promise<void> {
    const target = await this.find(workspace.id, userId)

    if (userId === actorId) {
      if (target.role === WORKSPACE_ROLE.OWNER) {
        throw new ConflictException({
          message: OWNER_CANNOT_LEAVE_MESSAGE,
          code: ERROR_CODE.OWNER_CANNOT_LEAVE,
        })
      }
    } else if (!canRemoveMember(actorRole, target.role)) {
      throw new ForbiddenException(WORKSPACE_FORBIDDEN_MESSAGE)
    }

    const { count } = await this.prisma.membership.deleteMany({
      where: { userId, workspaceId: workspace.id, role: target.role },
    })

    if (count === 0) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)
  }

  private async find(workspaceId: string, userId: string) {
    const target = await this.prisma.membership.findUnique({
      where: { userId_workspaceId: { userId, workspaceId } },
      select: MEMBER_SELECT,
    })

    if (!target) throw new NotFoundException(MEMBER_NOT_FOUND_MESSAGE)

    return target
  }
}
