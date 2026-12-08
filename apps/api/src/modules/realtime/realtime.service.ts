import { Injectable } from '@nestjs/common'
import { RealtimeGateway } from './realtime.gateway'
import { toProjectRoom, toUserRoom, toWorkspaceRoom } from './realtime.utils'

@Injectable()
export class RealtimeService {
  constructor(private readonly gateway: RealtimeGateway) {}

  toUser(userId: string, event: string, payload: unknown): void {
    this.emit(toUserRoom(userId), event, payload)
  }

  toWorkspace(workspaceId: string, event: string, payload: unknown): void {
    this.emit(toWorkspaceRoom(workspaceId), event, payload)
  }

  toProject(projectId: string, event: string, payload: unknown): void {
    this.emit(toProjectRoom(projectId), event, payload)
  }

  private emit(room: string, event: string, payload: unknown): void {
    this.gateway.server.to(room).emit(event, payload)
  }
}
