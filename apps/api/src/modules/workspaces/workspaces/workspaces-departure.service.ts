import { ConflictException, Injectable } from '@nestjs/common'
import { AUDIT_EVENT_TYPE, ERROR_CODE, WORKSPACE_ROLE } from '@atrium/shared'
import {
  MembersService,
  type LockedMembership,
  type MembershipWithdrawal,
} from '@modules/workspaces/members'
import { WorkspacesRemovalService } from './workspaces-removal.service'
import { WorkspacesRepository } from './workspaces.repository'
import { OWNS_WORKSPACES_MESSAGE } from './workspaces.constants'
import type {
  RemovedWorkspace,
  WorkspaceDeletedPayload,
  WorkspacesDeparture,
} from './workspaces.types'

@Injectable()
export class WorkspacesDepartureService {
  constructor(
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly workspacesRemovalService: WorkspacesRemovalService,
    private readonly membersService: MembersService,
  ) {}

  async depart(userId: string): Promise<WorkspacesDeparture> {
    const memberships = await this.membersService.reserveMembershipsOf(userId)

    const deleted = await this.eraseSole(userId, memberships)

    const withdrawals = await this.withdrawFromOthers(userId, memberships)

    return { deleted, withdrawals }
  }

  async announce(departure: WorkspacesDeparture): Promise<void> {
    const { deleted, withdrawals } = departure

    for (const withdrawal of withdrawals) {
      await this.membersService.announceWithdrawal(withdrawal)
    }

    for (const event of deleted) {
      await this.workspacesRemovalService.announce(event)
    }
  }

  private async eraseSole(
    userId: string,
    memberships: readonly LockedMembership[],
  ): Promise<WorkspaceDeletedPayload[]> {
    const owned = await this.reserveOwned(userId, memberships)

    const deleted: WorkspaceDeletedPayload[] = []

    for (const workspace of owned) {
      deleted.push(await this.workspacesRemovalService.erase(userId, workspace))
    }

    return deleted
  }

  private async reserveOwned(
    userId: string,
    memberships: readonly LockedMembership[],
  ): Promise<RemovedWorkspace[]> {
    const ownedIds = memberships
      .filter(({ role }) => role === WORKSPACE_ROLE.OWNER)
      .map(({ workspaceId }) => workspaceId)

    if (ownedIds.length === 0) return []

    const owned = await this.workspacesRepository.lockRows(ownedIds)

    const sharedIds = new Set(
      await this.membersService.findSharedWorkspaceIds(ownedIds, userId),
    )

    const shared = owned.filter(({ id }) => sharedIds.has(id))

    if (shared.length === 0) return owned

    const workspaces = shared.map(({ slug, name }) => ({ slug, name }))

    throw new ConflictException({
      message: OWNS_WORKSPACES_MESSAGE,
      code: ERROR_CODE.OWNS_WORKSPACES,
      details: { workspaces },
    })
  }

  private async withdrawFromOthers(
    userId: string,
    memberships: readonly LockedMembership[],
  ): Promise<MembershipWithdrawal[]> {
    const withdrawals: MembershipWithdrawal[] = []

    for (const { workspaceId, role } of memberships) {
      if (role === WORKSPACE_ROLE.OWNER) continue

      const withdrawal = await this.membersService.withdraw({
        type: AUDIT_EVENT_TYPE.MEMBER_LEFT,
        workspaceId,
        userId,
        role,
        actorId: userId,
      })

      if (withdrawal) withdrawals.push(withdrawal)
    }

    return withdrawals
  }
}
