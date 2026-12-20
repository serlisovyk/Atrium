import type { INestApplication } from '@nestjs/common'
import { io, type Socket } from 'socket.io-client'
import request from 'supertest'
import type { App } from 'supertest/types'
import { expect, vi } from 'vitest'
import type { z } from 'zod'
import {
  projectPresenceEventSchema,
  projectResponseSchema,
  SOCKET_EVENT,
  SOCKET_PATH,
  statusesResponseSchema,
  TAB_ID_HEADER,
  taskResponseSchema,
} from '@atrium/shared'
import { RealtimeGateway } from '@modules/platform/realtime/realtime.gateway'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

export const WAIT_MS = 2000

export const SILENCE_MS = 300

export const TAB_ID = crypto.randomUUID()

export const ALL_EVENTS = Object.values(SOCKET_EVENT).filter(
  (event) =>
    event !== SOCKET_EVENT.JOIN_PROJECT &&
    event !== SOCKET_EVENT.JOIN_WORKSPACE &&
    event !== SOCKET_EVENT.LEAVE_PROJECT &&
    event !== SOCKET_EVENT.PROJECT_PRESENCE &&
    event !== SOCKET_EVENT.ACCESS_REVOKED &&
    event !== SOCKET_EVENT.SESSION_ENDED,
)

export interface Scene {
  team: Team
  key: string
  projectId: string
  workspaceSocket: Socket
  projectSocket: Socket
}

export function basePath(team: Team) {
  return `${WORKSPACES_PATH}/${team.slug}`
}

export function as(session: Session, call: request.Test) {
  return call.set('Authorization', `Bearer ${session.token}`)
}

export function tasksUrl(scene: Scene, suffix = '') {
  const { team, key } = scene

  return `${basePath(team)}/projects/${key}/tasks${suffix}`
}

export function statusesUrl(scene: Scene, suffix = '') {
  const { team, key } = scene

  return `${basePath(team)}/projects/${key}/statuses${suffix}`
}

export function labelsUrl(scene: Scene, suffix = '') {
  const { team, key } = scene

  return `${basePath(team)}/projects/${key}/labels${suffix}`
}

export function taskTemplatesUrl(scene: Scene, suffix = '') {
  const { team, key } = scene

  return `${basePath(team)}/projects/${key}/task-templates${suffix}`
}

export function next<T extends z.ZodType>(
  socket: Socket,
  event: string,
  schema: T,
): Promise<z.infer<T>> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`no ${event}`)), WAIT_MS)

    socket.once(event, (payload: unknown) => {
      clearTimeout(timer)
      resolve(schema.parse(payload))
    })
  })
}

export function whenClosed(socket: Socket): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('still connected')), WAIT_MS)

    socket.once('disconnect', (reason: string) => {
      clearTimeout(timer)
      resolve(reason)
    })
  })
}

export async function receivesNothing(socket: Socket, ...events: string[]) {
  let isReceived = false

  const listener = () => {
    isReceived = true
  }

  for (const event of events) socket.on(event, listener)

  await new Promise((resolve) => setTimeout(resolve, SILENCE_MS))

  for (const event of events) socket.off(event, listener)

  return !isReceived
}

async function roomsOf(target: INestApplication, socket: Socket) {
  if (!socket.id) throw new Error('The socket is not connected')

  const { server } = target.get(RealtimeGateway)

  const [remote] = await server.in(socket.id).fetchSockets()

  return remote?.rooms ?? new Set<string>()
}

/**
 * A join has no reply, so a test reads the rooms of the socket on the server: the
 * join is in when a room appears, refused when none does within `SILENCE_MS`.
 */
export async function joinRoom(
  target: INestApplication,
  socket: Socket,
  event: string,
  payload: unknown,
) {
  const before = (await roomsOf(target, socket)).size

  socket.emit(event, payload)

  await vi.waitFor(
    async () => {
      expect((await roomsOf(target, socket)).size).toBeGreaterThan(before)
    },
    { timeout: WAIT_MS },
  )
}

export async function isJoinRefused(
  target: INestApplication,
  socket: Socket,
  event: string,
  payload: unknown,
) {
  const before = (await roomsOf(target, socket)).size

  socket.emit(event, payload)

  await new Promise((resolve) => setTimeout(resolve, SILENCE_MS))

  return (await roomsOf(target, socket)).size === before
}

export function createRealtimeHarness(emailDomain: string) {
  let app: INestApplication
  let secondApp: INestApplication
  let prisma: PrismaService
  let server: App

  const sockets: Socket[] = []

  const { registerUser, createTeam, addMember, deleteTestData } =
    createIntegrationHelpers(
      () => server,
      () => prisma,
      emailDomain,
    )

  async function connect(session: Session, target = app): Promise<Socket> {
    const socket = io(await target.getUrl(), {
      path: SOCKET_PATH,
      auth: { token: session.token },
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    })

    sockets.push(socket)

    return new Promise((resolve, reject) => {
      socket.once('connect', () => resolve(socket))
      socket.once('connect_error', reject)
    })
  }

  function joinWorkspace(socket: Socket, workspaceId: string, target = app) {
    return joinRoom(target, socket, SOCKET_EVENT.JOIN_WORKSPACE, { workspaceId })
  }

  function joinProject(socket: Socket, projectId: string, target = app) {
    return joinRoom(target, socket, SOCKET_EVENT.JOIN_PROJECT, { projectId })
  }

  function isProjectRefused(socket: Socket, projectId: string) {
    return isJoinRefused(app, socket, SOCKET_EVENT.JOIN_PROJECT, { projectId })
  }

  async function createProject(team: Team, key: string) {
    const response = await as(
      team.owner,
      request(server).post(`${basePath(team)}/projects`),
    ).send({ name: `Project ${key}`, key })

    return projectResponseSchema.parse(response.body).project
  }

  async function createScene(): Promise<Scene> {
    const team = await createTeam('Team')
    const key = `K${crypto.randomUUID().slice(0, 4).toUpperCase().replaceAll(/\d/g, 'Z')}`
    const project = await createProject(team, key)
    const workspaceSocket = await connect(team.owner)
    const projectSocket = await connect(team.owner)

    const ownPresence = next(
      projectSocket,
      SOCKET_EVENT.PROJECT_PRESENCE,
      projectPresenceEventSchema,
    )

    await joinWorkspace(workspaceSocket, team.id)
    await joinProject(projectSocket, project.id)
    await ownPresence

    return { team, key, projectId: project.id, workspaceSocket, projectSocket }
  }

  async function createTask(scene: Scene, body: object = {}) {
    const response = await as(
      scene.team.owner,
      request(server).post(tasksUrl(scene)),
    )
      .set(TAB_ID_HEADER, TAB_ID)
      .send({ title: 'Task', ...body })

    return taskResponseSchema.parse(response.body).task
  }

  async function listStatuses(scene: Scene) {
    const response = await as(
      scene.team.owner,
      request(server).get(statusesUrl(scene)),
    )

    return statusesResponseSchema.parse(response.body).statuses
  }

  async function start() {
    ;({ app, prisma, server } = await createIntegrationApp())
    ;({ app: secondApp } = await createIntegrationApp())
  }

  function disconnectAll() {
    for (const socket of sockets.splice(0)) socket.disconnect()
  }

  async function stop() {
    await deleteTestData()
    await secondApp.close()
    await app.close()
  }

  return {
    get server() {
      return server
    },
    get app() {
      return app
    },
    get secondApp() {
      return secondApp
    },
    get prisma() {
      return prisma
    },
    registerUser,
    createTeam,
    addMember,
    connect,
    joinWorkspace,
    joinProject,
    isProjectRefused,
    createProject,
    createScene,
    createTask,
    listStatuses,
    start,
    disconnectAll,
    stop,
  }
}
