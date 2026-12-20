import { Injectable } from '@nestjs/common'
import {
  type MemberRemovedPayload,
  type MemberRoleChangedPayload,
} from '@modules/workspaces/members'
import { OnBusEvent } from '@common/events'
import { MEMBER_BUS_EVENT } from '@shared/constants'
import { TaskWatchersService } from '../task-watchers.service'

@Injectable()
export class TaskWatchersMemberListener {
  constructor(private readonly taskWatchersService: TaskWatchersService) {}

  @OnBusEvent(MEMBER_BUS_EVENT.ROLE_CHANGED)
  async onRoleChanged(event: MemberRoleChangedPayload): Promise<void> {
    const { userId, projectIds, isAccessRevoked } = event

    if (!isAccessRevoked) return

    await this.taskWatchersService.removeOfProjects(userId, projectIds)
  }

  @OnBusEvent(MEMBER_BUS_EVENT.REMOVED)
  onRemoved(event: MemberRemovedPayload): Promise<void> {
    const { userId, workspaceId } = event

    return this.taskWatchersService.removeOfMember(userId, workspaceId)
  }
}
