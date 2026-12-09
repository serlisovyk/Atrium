import { Logger } from '@nestjs/common'
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  type OnGatewayConnection,
  type OnGatewayInit,
} from '@nestjs/websockets'
import type { Server } from 'socket.io'
import {
  joinProjectRoomRequestSchema,
  joinWorkspaceRoomRequestSchema,
  SOCKET_DISCONNECT_REASON,
  SOCKET_ERROR_CODE,
  SOCKET_EVENT,
  SOCKET_PATH,
  type RoomJoinResponse,
  type SessionEndedEvent,
} from '@atrium/shared'
import { RealtimeAccessService } from './realtime-access.service'
import { RealtimeAuthService } from './realtime-auth.service'
import { JOINED, REFUSED } from './realtime.constants'
import type { AuthSocket } from './realtime.types'
import {
  readHandshakeToken,
  toProjectRoom,
  toSocketError,
  toUserRoom,
  toWorkspaceRoom,
} from './realtime.utils'

@WebSocketGateway({ path: SOCKET_PATH })
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection {
  private readonly logger = new Logger(RealtimeGateway.name)

  @WebSocketServer()
  server!: Server

  constructor(
    private readonly authService: RealtimeAuthService,
    private readonly accessService: RealtimeAccessService,
  ) {}

  afterInit(server: Server): void {
    server.use((socket: AuthSocket, next) => {
      void this.authenticate(socket, next)
    })
  }

  async handleConnection(socket: AuthSocket): Promise<void> {
    const { user, expiresAt } = socket.data

    if (!user || socket.disconnected) return

    if (expiresAt !== undefined) this.endAtExpiry(socket, expiresAt)

    await socket.join(toUserRoom(user.id))
  }

  @SubscribeMessage(SOCKET_EVENT.JOIN_WORKSPACE)
  joinWorkspace(
    @ConnectedSocket() socket: AuthSocket,
    @MessageBody() body: unknown,
  ): Promise<RoomJoinResponse> {
    return this.join(socket, async (userId) => {
      const request = joinWorkspaceRoomRequestSchema.safeParse(body)

      if (!request.success) return null

      const { workspaceId } = request.data

      const isAllowed = await this.accessService.canJoinWorkspace(
        userId,
        workspaceId,
      )

      return isAllowed ? toWorkspaceRoom(workspaceId) : null
    })
  }

  @SubscribeMessage(SOCKET_EVENT.JOIN_PROJECT)
  joinProject(
    @ConnectedSocket() socket: AuthSocket,
    @MessageBody() body: unknown,
  ): Promise<RoomJoinResponse> {
    return this.join(socket, async (userId) => {
      const request = joinProjectRoomRequestSchema.safeParse(body)

      if (!request.success) return null

      const { projectId } = request.data

      const isAllowed = await this.accessService.canJoinProject(userId, projectId)

      return isAllowed ? toProjectRoom(projectId) : null
    })
  }

  private async authenticate(
    socket: AuthSocket,
    next: (error?: Error) => void,
  ): Promise<void> {
    try {
      const token = readHandshakeToken(socket.handshake.auth)

      const authenticated = await this.authService.authenticate(token)

      if (authenticated) {
        socket.data.user = authenticated.user
        socket.data.expiresAt = authenticated.expiresAt

        next()
      } else {
        next(toSocketError(SOCKET_ERROR_CODE.UNAUTHORIZED))
      }
    } catch (error) {
      this.logger.error(error)

      next(toSocketError(SOCKET_ERROR_CODE.INTERNAL))
    }
  }

  private endAtExpiry(socket: AuthSocket, expiresAt: number): void {
    const timer = setTimeout(
      () => {
        const event: SessionEndedEvent = {
          reason: SOCKET_DISCONNECT_REASON.TOKEN_EXPIRED,
        }

        socket.emit(SOCKET_EVENT.SESSION_ENDED, event)
        socket.disconnect()
      },
      Math.max(expiresAt - Date.now(), 0),
    )

    socket.once('disconnect', () => clearTimeout(timer))
  }

  private async join(
    socket: AuthSocket,
    findRoom: (userId: string) => Promise<string | null>,
  ): Promise<RoomJoinResponse> {
    const user = socket.data.user

    if (!user) return REFUSED

    try {
      const room = await findRoom(user.id)

      if (!room) return REFUSED

      await socket.join(room)

      return JOINED
    } catch (error) {
      this.logger.error(error)

      return REFUSED
    }
  }
}
