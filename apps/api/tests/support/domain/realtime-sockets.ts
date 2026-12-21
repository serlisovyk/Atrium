import type { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { io, type Socket } from 'socket.io-client'
import { SOCKET_EVENT, SOCKET_PATH } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import type { ApiClient } from '@tests/support/http/api-client'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Team } from '@tests/support/integration/types'
import { isJoinRefused, joinRoom } from '@tests/support/realtime/harness'

export const EVENT = 'test:event'

export const DELETED = { projectId: crypto.randomUUID() }

const WAIT_MS = 2000

const SILENCE_MS = 300

interface ConnectError extends Error {
  data?: unknown
}

export function createRealtimeHarness(
  getApp: () => INestApplication,
  getApi: () => ApiClient,
  getPrisma: () => PrismaService,
  emailDomain: string,
) {
  const sockets: Socket[] = []

  const helpers = createIntegrationHelpers(getApi, getPrisma, emailDomain)

  async function openSocket(auth: object, target = getApp()): Promise<Socket> {
    const socket = io(await target.getUrl(), {
      path: SOCKET_PATH,
      auth,
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    })

    sockets.push(socket)

    return socket
  }

  async function connectWith(auth: object, target = getApp()): Promise<Socket> {
    const socket = await openSocket(auth, target)

    return new Promise((resolve, reject) => {
      socket.once('connect', () => resolve(socket))
      socket.once('connect_error', reject)
    })
  }

  function connect(token?: string, target = getApp()) {
    return connectWith(token === undefined ? {} : { token }, target)
  }

  async function connectError(auth: object): Promise<ConnectError> {
    const error: unknown = await connectWith(auth).then(
      () => undefined,
      (reason: unknown) => reason,
    )

    if (!(error instanceof Error)) throw new TypeError('The connection did not fail')

    return error
  }

  function receive(socket: Socket, event = EVENT): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('no event')), WAIT_MS)

      socket.once(event, (payload: unknown) => {
        clearTimeout(timer)
        resolve(payload)
      })
    })
  }

  async function receivesNothing(socket: Socket, event = EVENT): Promise<boolean> {
    let isReceived = false

    const listener = () => {
      isReceived = true
    }

    socket.on(event, listener)
    await new Promise((resolve) => setTimeout(resolve, SILENCE_MS))
    socket.off(event, listener)

    return !isReceived
  }

  function joinWorkspace(socket: Socket, { id }: Pick<Team, 'id'>) {
    return joinRoom(getApp(), socket, SOCKET_EVENT.JOIN_WORKSPACE, {
      workspaceId: id,
    })
  }

  function joinProject(socket: Socket, projectId: string) {
    return joinRoom(getApp(), socket, SOCKET_EVENT.JOIN_PROJECT, { projectId })
  }

  function isRefused(socket: Socket, event: string, payload: unknown) {
    return isJoinRefused(getApp(), socket, event, payload)
  }

  function isWorkspaceRefused(socket: Socket, { id }: Pick<Team, 'id'>) {
    return isRefused(socket, SOCKET_EVENT.JOIN_WORKSPACE, { workspaceId: id })
  }

  function isProjectRefused(socket: Socket, projectId: string) {
    return isRefused(socket, SOCKET_EVENT.JOIN_PROJECT, { projectId })
  }

  function sessionIdOf(token: string) {
    const payload = getApp()
      .get(JwtService, { strict: false })
      .decode<{ sid: string }>(token)

    return payload.sid
  }

  function disconnectSockets() {
    for (const socket of sockets.splice(0)) socket.disconnect()
  }

  return {
    ...helpers,
    sockets,
    openSocket,
    connect,
    connectError,
    receive,
    receivesNothing,
    joinWorkspace,
    joinProject,
    isRefused,
    isWorkspaceRefused,
    isProjectRefused,
    sessionIdOf,
    disconnectSockets,
  }
}
