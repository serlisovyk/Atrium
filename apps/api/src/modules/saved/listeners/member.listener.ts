import { Injectable } from '@nestjs/common'
import { OnEvent } from '@nestjs/event-emitter'
import {
  type MemberRemovedPayload,
  type MemberRoleChangedPayload,
} from '@modules/workspaces/members'
import { MEMBER_BUS_EVENT } from '@shared/constants'
import { SavedService } from '../saved.service'

@Injectable()
export class MemberSavedListener {
  constructor(private readonly savedService: SavedService) {}

  @OnEvent(MEMBER_BUS_EVENT.ROLE_CHANGED)
  async onRoleChanged(event: MemberRoleChangedPayload): Promise<void> {
    const { userId, projectIds, isAccessRevoked } = event

    if (!isAccessRevoked) return

    await this.savedService.removeOfProjects(userId, projectIds)
  }

  @OnEvent(MEMBER_BUS_EVENT.REMOVED)
  onRemoved(event: MemberRemovedPayload): Promise<void> {
    const { userId, workspaceId } = event

    return this.savedService.removeOfMember(userId, workspaceId)
  }
}
