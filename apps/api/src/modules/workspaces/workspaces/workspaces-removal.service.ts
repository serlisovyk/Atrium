import { Injectable } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { AUDIT_EVENT_TYPE } from '@atrium/shared'
import { AuditService } from '@modules/platform/audit'
import { ProjectsService } from '@modules/tracker/projects'
import { MembersService } from '@modules/workspaces/members'
import { emitBusEvent } from '@common/events'
import { WORKSPACE_BUS_EVENT } from '@shared/constants'
import { WorkspacesRepository } from './workspaces.repository'
import type { RemovedWorkspace, WorkspaceDeletedPayload } from './workspaces.types'

@Injectable()
export class WorkspacesRemovalService {
  constructor(
    private readonly workspacesRepository: WorkspacesRepository,
    private readonly auditService: AuditService,
    private readonly eventEmitter: EventEmitter2,
    private readonly projectsService: ProjectsService,
    private readonly membersService: MembersService,
  ) {}

  async erase(
    actorId: string,
    workspace: RemovedWorkspace,
  ): Promise<WorkspaceDeletedPayload> {
    const { id, name, slug } = workspace

    const userIds = await this.membersService.findUserIds(id)

    const projectIds = await this.projectsService.findIds(id)

    await this.workspacesRepository.delete(id)

    await this.auditService.record({
      type: AUDIT_EVENT_TYPE.WORKSPACE_DELETED,
      actorId,
      workspaceId: id,
      details: { name, slug },
    })

    return { workspaceId: id, userIds, projectIds }
  }

  async announce(event: WorkspaceDeletedPayload): Promise<void> {
    await emitBusEvent(this.eventEmitter, WORKSPACE_BUS_EVENT.DELETED, event)
  }
}
