import { Logger, type OnModuleDestroy } from '@nestjs/common'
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
  type ProjectPresenceEvent,
  type RoomJoinResponse,
  type SessionEndedEvent,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { RealtimeAuthService } from './realtime-auth.service'
import {
  ignoreError,
  readHandshakeToken,
  readProjectId,
  toPresenceUsers,
  toProjectRoom,
  toSocketError,
  toUserRoom,
  toWorkspaceRoom,
} from './realtime.utils'
import {
  JOINED,
  PRESENCE_DISCONNECT_DELAY_MS,
  REFUSED,
  SOCKET_IO_EVENT,
} from './realtime.constants'
import type { AuthServer, AuthSocket } from './realtime.types'

@WebSocketGateway({ path: SOCKET_PATH })
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy
{
  private readonly logger = new Logger(RealtimeGateway.name)

  private readonly queues = new WeakMap<AuthSocket, Promise<unknown>>()

  private readonly announcements = new Map<string, NodeJS.Timeout>()

  @WebSocketServer()
  server!: AuthServer

  constructor(
    private readonly authService: RealtimeAuthService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly projectAccessService: ProjectAccessService,
  ) {}

  afterInit(server: Server): void {
    server.use((socket: AuthSocket, next) => {
      void this.authenticate(socket, next)
    })
  }

  async handleConnection(socket: AuthSocket): Promise<void> {
    const { user, expiresAt } = socket.data

    if (!user || socket.disconnected) return

    this.logger.debug({ userId: user.id }, 'Socket connected')

    socket.once(SOCKET_IO_EVENT.DISCONNECT, () => {
      this.logger.debug({ userId: user.id }, 'Socket disconnected')
    })

    if (expiresAt !== undefined) this.endAtExpiry(socket, expiresAt)

    socket.on(SOCKET_IO_EVENT.DISCONNECTING, () => {
      for (const room of socket.rooms) {
        const projectId = readProjectId(room)

        if (projectId) this.announceAfterDelay(projectId)
      }
    })

    await socket.join(toUserRoom(user.id))
  }

  onModuleDestroy(): void {
    for (const timer of this.announcements.values()) clearTimeout(timer)

    this.announcements.clear()
  }

  async broadcastPresence(
    projectId: string,
    excludedUserIds: readonly string[] = [],
  ): Promise<void> {
    try {
      const room = toProjectRoom(projectId)

      const sockets = await this.server.in(room).fetchSockets()

      const people = sockets.map(({ data }) => {
        const { user, name } = data

        return { id: user?.id, name }
      })

      const event: ProjectPresenceEvent = {
        projectId,
        users: toPresenceUsers(people, excludedUserIds),
      }

      this.server
        .to(room)
        .except(excludedUserIds.map(toUserRoom))
        .emit(SOCKET_EVENT.PROJECT_PRESENCE, event)
    } catch (error) {
      this.logger.error(error)
    }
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

      const isAllowed = await this.workspaceAccessService.isFullMember(
        userId,
        workspaceId,
      )

      if (!isAllowed) return null

      return toWorkspaceRoom(workspaceId)
    })
  }

  @SubscribeMessage(SOCKET_EVENT.JOIN_PROJECT)
  joinProject(
    @ConnectedSocket() socket: AuthSocket,
    @MessageBody() body: unknown,
  ): Promise<RoomJoinResponse> {
    const request = joinProjectRoomRequestSchema.safeParse(body)

    if (!request.success) return Promise.resolve(REFUSED)

    const { projectId } = request.data

    return this.inOrder(socket, () =>
      this.join(
        socket,
        async (userId) => {
          const isAllowed = await this.projectAccessService.canSee(userId, projectId)

          if (!isAllowed) return null

          return toProjectRoom(projectId)
        },
        () => this.broadcastPresence(projectId),
      ),
    )
  }

  @SubscribeMessage(SOCKET_EVENT.LEAVE_PROJECT)
  leaveProject(
    @ConnectedSocket() socket: AuthSocket,
    @MessageBody() body: unknown,
  ): Promise<void> {
    const request = joinProjectRoomRequestSchema.safeParse(body)

    if (!request.success) return Promise.resolve()

    const { projectId } = request.data

    return this.inOrder(socket, async () => {
      const room = toProjectRoom(projectId)

      if (!socket.rooms.has(room)) return

      await socket.leave(room)
      await this.broadcastPresence(projectId)
    })
  }

  private async authenticate(
    socket: AuthSocket,
    next: (error?: Error) => void,
  ): Promise<void> {
    try {
      const token = readHandshakeToken(socket.handshake.auth)

      const authenticated = await this.authService.authenticate(token)

      if (!authenticated) {
        next(toSocketError(SOCKET_ERROR_CODE.UNAUTHORIZED))

        return
      }

      socket.data.user = authenticated.user
      socket.data.name = authenticated.name
      socket.data.expiresAt = authenticated.expiresAt

      next()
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

    socket.once(SOCKET_IO_EVENT.DISCONNECT, () => clearTimeout(timer))
  }

  private announceAfterDelay(projectId: string): void {
    if (this.announcements.has(projectId)) return

    const timer = setTimeout(() => {
      this.announcements.delete(projectId)
      void this.broadcastPresence(projectId)
    }, PRESENCE_DISCONNECT_DELAY_MS)

    timer.unref()
    this.announcements.set(projectId, timer)
  }

  private inOrder<Result>(
    socket: AuthSocket,
    task: () => Promise<Result>,
  ): Promise<Result> {
    const run = (this.queues.get(socket) ?? Promise.resolve()).then(task)

    this.queues.set(socket, run.catch(ignoreError))

    return run
  }

  private async join(
    socket: AuthSocket,
    findRoom: (userId: string) => Promise<string | null>,
    afterJoin?: () => Promise<void>,
  ): Promise<RoomJoinResponse> {
    const user = socket.data.user

    if (!user) return REFUSED

    try {
      const room = await findRoom(user.id)

      if (!room) return REFUSED

      await socket.join(room)
      void afterJoin?.()

      return JOINED
    } catch (error) {
      this.logger.error(error)

      return REFUSED
    }
  }
}
