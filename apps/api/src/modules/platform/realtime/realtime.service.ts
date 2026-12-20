import { Injectable, Logger } from '@nestjs/common'
import {
  SOCKET_DISCONNECT_REASON,
  SOCKET_EVENT,
  type AccessRevokedEvent,
  type SessionEndedEvent,
} from '@atrium/shared'
import { getTabId } from '@shared/request-context'
import { RealtimeGateway } from './realtime.gateway'
import { toProjectRoom, toUserRoom, toWorkspaceRoom } from './realtime.utils'
import type { ProjectEventData, WorkspaceEventData } from './realtime.types'

@Injectable()
export class RealtimeService {
  private readonly logger = new Logger(RealtimeService.name)

  constructor(private readonly gateway: RealtimeGateway) {}

  toUser(userId: string, event: string, payload: unknown): void {
    this.emit(toUserRoom(userId), event, payload)
  }

  publishToWorkspace<Event extends keyof WorkspaceEventData>(
    workspaceId: string,
    event: Event,
    data: WorkspaceEventData[Event],
  ): void {
    this.toWorkspace(workspaceId, event, { originId: getTabId(), ...data })
  }

  publishToProject<Event extends keyof ProjectEventData>(
    projectId: string,
    event: Event,
    data: ProjectEventData[Event],
    originId: string | null = getTabId(),
  ): void {
    this.toProject(projectId, event, { originId, ...data })
  }

  publishResync(projectId: string): void {
    this.publishToProject(projectId, SOCKET_EVENT.PROJECT_RESYNC, { projectId })
  }

  revokeWorkspaceAccess(
    userIds: readonly string[],
    workspaceId: string,
    projectIds: readonly string[],
  ): void {
    this.revoke(
      userIds,
      [toWorkspaceRoom(workspaceId), ...projectIds.map(toProjectRoom)],
      { workspaceId, projectId: null },
      projectIds,
    )
  }

  revokeProjectAccess(
    userIds: readonly string[],
    workspaceId: string,
    projectId: string,
  ): void {
    this.revoke(userIds, [toProjectRoom(projectId)], { workspaceId, projectId }, [
      projectId,
    ])
  }

  disconnectUser(userId: string): void {
    const event: SessionEndedEvent = {
      reason: SOCKET_DISCONNECT_REASON.SESSION_REVOKED,
    }

    this.toUser(userId, SOCKET_EVENT.SESSION_ENDED, event)

    this.run(() => {
      this.gateway.server.in(toUserRoom(userId)).disconnectSockets()
    })
  }

  private toWorkspace(workspaceId: string, event: string, payload: unknown): void {
    this.emit(toWorkspaceRoom(workspaceId), event, payload)
  }

  private toProject(projectId: string, event: string, payload: unknown): void {
    this.emit(toProjectRoom(projectId), event, payload)
  }

  private revoke(
    userIds: readonly string[],
    rooms: readonly string[],
    payload: AccessRevokedEvent,
    projectIds: readonly string[],
  ): void {
    for (const userId of userIds) {
      this.run(() => {
        this.gateway.server.in(toUserRoom(userId)).socketsLeave([...rooms])
      })

      this.toUser(userId, SOCKET_EVENT.ACCESS_REVOKED, payload)
    }

    for (const projectId of projectIds) {
      void this.gateway.broadcastPresence(projectId, userIds)
    }
  }

  private emit(room: string, event: string, payload: unknown): void {
    this.run(() => {
      this.gateway.server.to(room).emit(event, payload)
    })
  }

  private run(send: () => void): void {
    try {
      send()
    } catch (error) {
      this.logger.error(error)
    }
  }
}
