import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common'
import {
  AUDIT_EVENT_TYPE,
  ERROR_CODE,
  type DeleteAccountRequest,
} from '@atrium/shared'
import { DeletedUsersService } from '@modules/identity/auth/deleted-users'
import { SessionsService, UNAUTHORIZED_MESSAGE } from '@modules/identity/sessions'
import { ServerAdminsService, UsersService } from '@modules/identity/users'
import { AuditService } from '@modules/platform/audit'
import { FileAssignmentService } from '@modules/platform/files/assignment'
import { WorkspacesDepartureService } from '@modules/workspaces/workspaces'
import { PrismaService } from '@common/prisma'
import { AccountService } from './account.service'
import { SERVER_ADMIN_DELETION_MESSAGE } from './account.constants'
import type { ErasedAccount } from './account.types'

@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountService: AccountService,
    private readonly usersService: UsersService,
    private readonly serverAdminsService: ServerAdminsService,
    private readonly sessionsService: SessionsService,
    private readonly auditService: AuditService,
    private readonly fileAssignmentService: FileAssignmentService,
    private readonly departureService: WorkspacesDepartureService,
    private readonly deletedUsersService: DeletedUsersService,
  ) {}

  async erase(userId: string, request: DeleteAccountRequest): Promise<void> {
    await this.accountService.assertPassword(userId, request.currentPassword)

    await this.assertNotServerAdmin(userId)

    const erased = await this.prisma.runTransaction(() => this.eraseRows(userId))

    await this.announce(userId, erased)
  }

  private async assertNotServerAdmin(userId: string): Promise<void> {
    const account = await this.usersService.findSummaryById(userId)

    if (!account) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    if (!this.serverAdminsService.isServerAdmin(account.email)) return

    throw new ConflictException({
      message: SERVER_ADMIN_DELETION_MESSAGE,
      code: ERROR_CODE.CANNOT_DELETE_SERVER_ADMIN,
    })
  }

  private async eraseRows(userId: string): Promise<ErasedAccount> {
    const isReserved = await this.usersService.reserve(userId)

    if (!isReserved) throw new UnauthorizedException(UNAUTHORIZED_MESSAGE)

    await this.sessionsService.closeAll(userId)

    const locked = await this.usersService.reserveAvatar(userId)

    const departure = await this.departureService.depart(userId)

    const avatarFileId = locked?.avatarFileId ?? null

    if (avatarFileId) await this.fileAssignmentService.release(avatarFileId)

    await this.auditService.record({
      type: AUDIT_EVENT_TYPE.ACCOUNT_DELETED,
      actorId: userId,
      targetId: userId,
    })

    await this.usersService.erase(userId)

    return { departure, avatarFileId }
  }

  private async announce(userId: string, erased: ErasedAccount): Promise<void> {
    const { departure, avatarFileId } = erased

    await this.deletedUsersService.remember(userId)

    await this.sessionsService.announceEnded(userId)

    await this.departureService.announce(departure)

    if (avatarFileId) this.fileAssignmentService.queueRemoval(avatarFileId)
  }
}
