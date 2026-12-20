import { Logger, type INestApplication } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { io, type Socket } from 'socket.io-client'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import {
  projectResponseSchema,
  sessionEndedEventSchema,
  SOCKET_DISCONNECT_REASON,
  SOCKET_ERROR_CODE,
  SOCKET_EVENT,
  SOCKET_PATH,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { RealtimeService } from '@modules/platform/realtime'
import { getEnv } from '@common/config'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'
import {
  isJoinRefused,
  joinRoom,
  next,
  whenClosed,
} from '@tests/support/realtime/harness'

const EMAIL_DOMAIN = '@realtime-integration.test'

const EVENT = 'test:event'

const DELETED = { projectId: crypto.randomUUID() }

const WAIT_MS = 2000

const SILENCE_MS = 300

let app: INestApplication
let secondApp: INestApplication
let prisma: PrismaService
let server: App

const sockets: Socket[] = []

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => server,
    () => prisma,
    EMAIL_DOMAIN,
  )

async function openSocket(auth: object, target = app): Promise<Socket> {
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

async function connectWith(auth: object, target = app): Promise<Socket> {
  const socket = await openSocket(auth, target)

  return new Promise((resolve, reject) => {
    socket.once('connect', () => resolve(socket))
    socket.once('connect_error', reject)
  })
}

function connect(token?: string, target = app) {
  return connectWith(token === undefined ? {} : { token }, target)
}

interface ConnectError extends Error {
  data?: unknown
}

async function connectError(auth: object): Promise<ConnectError> {
  const error: unknown = await connectWith(auth).then(
    () => undefined,
    (reason: unknown) => reason,
  )

  return error as ConnectError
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
  return joinRoom(app, socket, SOCKET_EVENT.JOIN_WORKSPACE, { workspaceId: id })
}

function joinProject(socket: Socket, projectId: string) {
  return joinRoom(app, socket, SOCKET_EVENT.JOIN_PROJECT, { projectId })
}

function isRefused(socket: Socket, event: string, payload: unknown) {
  return isJoinRefused(app, socket, event, payload)
}

function isWorkspaceRefused(socket: Socket, { id }: Pick<Team, 'id'>) {
  return isRefused(socket, SOCKET_EVENT.JOIN_WORKSPACE, { workspaceId: id })
}

function isProjectRefused(socket: Socket, projectId: string) {
  return isRefused(socket, SOCKET_EVENT.JOIN_PROJECT, { projectId })
}

async function createProject(team: Team, key: string) {
  const response = await request(server)
    .post(`${WORKSPACES_PATH}/${team.slug}/projects`)
    .set('Authorization', `Bearer ${team.owner.token}`)
    .send({ name: `Project ${key}`, key })

  return projectResponseSchema.parse(response.body).project
}

async function addGuest(team: Team, key: string, guest: Session) {
  await request(server)
    .post(`${WORKSPACES_PATH}/${team.slug}/projects/${key}/guests`)
    .set('Authorization', `Bearer ${team.owner.token}`)
    .send({ userId: guest.id })
}

function sessionIdOf(token: string) {
  const payload = app
    .get(JwtService, { strict: false })
    .decode<{ sid: string }>(token)

  return payload.sid
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
  ;({ app: secondApp } = await createIntegrationApp())
})

afterEach(() => {
  vi.restoreAllMocks()

  for (const socket of sockets.splice(0)) socket.disconnect()
})

afterAll(async () => {
  await deleteTestData()
  await secondApp.close()
  await app.close()
})

describe('the handshake', () => {
  test('connects a client with a fresh access token', async () => {
    const user = await registerUser()

    const socket = await connect(user.token)

    expect(socket.connected).toBe(true)
  })

  test('logs a connection and a disconnection at debug with the user id', async () => {
    const debug = vi.spyOn(Logger.prototype, 'debug').mockReturnValue()
    const user = await registerUser()

    const socket = await connect(user.token)

    await vi.waitFor(() => {
      expect(debug).toHaveBeenCalledWith({ userId: user.id }, 'Socket connected')
    })

    socket.disconnect()

    await vi.waitFor(() => {
      expect(debug).toHaveBeenCalledWith({ userId: user.id }, 'Socket disconnected')
    })
  })

  test('puts a connected client into its personal room', async () => {
    const user = await registerUser()
    const other = await registerUser()
    const socket = await connect(user.token)
    const otherSocket = await connect(other.token)
    const realtime = app.get(RealtimeService)

    const received = receive(socket)
    realtime.toUser(user.id, EVENT, { n: 1 })

    await expect(received).resolves.toEqual({ n: 1 })
    expect(await receivesNothing(otherSocket)).toBe(true)
  })

  test.each([
    ['no token', undefined],
    ['an empty token', ''],
    ['a garbage token', 'not.a.token'],
  ])('refuses %s with UNAUTHORIZED', async (_name, token) => {
    const error = await connectError({ token })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
    expect(error.data).toEqual({ code: SOCKET_ERROR_CODE.UNAUTHORIZED })
  })

  test('refuses an expired access token', async () => {
    const user = await registerUser()
    const expired = app
      .get(JwtService, { strict: false })
      .sign({ sub: user.id, sid: sessionIdOf(user.token) }, { expiresIn: -10 })

    const error = await connectError({ token: expired })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
  })

  test('refuses a token whose session is closed', async () => {
    const user = await registerUser()
    await prisma.db.refreshToken.deleteMany({ where: { userId: user.id } })

    const error = await connectError({ token: user.token })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
  })

  test('refuses a banned user', async () => {
    const user = await registerUser()
    await prisma.db.user.update({
      where: { id: user.id },
      data: { bannedAt: new Date(), banReason: 'test' },
    })

    const error = await connectError({ token: user.token })

    expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
  })

  test.each([[{ token: 42 }], [{ token: { value: 'x' } }], [{}]])(
    'refuses the auth %j',
    async (auth) => {
      const error = await connectError(auth)

      expect(error.message).toBe(SOCKET_ERROR_CODE.UNAUTHORIZED)
    },
  )
})

describe('joining a workspace room', () => {
  test('lets a member in and delivers what is sent to the workspace', async () => {
    const team = await createTeam()
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member.token)
    const outsider = await connect((await registerUser()).token)

    await joinWorkspace(socket, team)

    const received = receive(socket, SOCKET_EVENT.PROJECT_DELETED)
    app
      .get(RealtimeService)
      .publishToWorkspace(team.id, SOCKET_EVENT.PROJECT_DELETED, DELETED)

    await expect(received).resolves.toEqual({ originId: null, ...DELETED })
    expect(await receivesNothing(outsider, SOCKET_EVENT.PROJECT_DELETED)).toBe(true)
  })

  test('refuses a user who is not in the workspace', async () => {
    const team = await createTeam()
    const stranger = await connect((await registerUser()).token)

    expect(await isWorkspaceRefused(stranger, team)).toBe(true)

    app
      .get(RealtimeService)
      .publishToWorkspace(team.id, SOCKET_EVENT.PROJECT_DELETED, DELETED)

    expect(await receivesNothing(stranger, SOCKET_EVENT.PROJECT_DELETED)).toBe(true)
  })

  test('refuses a guest of the workspace', async () => {
    const team = await createTeam()
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)
    const socket = await connect(guest.token)

    expect(await isWorkspaceRefused(socket, team)).toBe(true)
  })

  test.each([
    ['an unknown workspace', { workspaceId: crypto.randomUUID() }],
    ['a slug instead of an id', { workspaceId: 'acme' }],
    ['no payload', undefined],
    ['a payload that is not an object', 'text'],
  ])('refuses %s without saying more', async (_name, payload) => {
    const socket = await connect((await registerUser()).token)

    expect(await isRefused(socket, SOCKET_EVENT.JOIN_WORKSPACE, payload)).toBe(true)
  })
})

describe('joining a project room', () => {
  test('lets the owner into their project and delivers its events', async () => {
    const team = await createTeam()
    const project = await createProject(team, 'ONE')
    const socket = await connect(team.owner.token)

    await joinProject(socket, project.id)

    const received = receive(socket, SOCKET_EVENT.PROJECT_RESYNC)
    app.get(RealtimeService).publishResync(project.id)

    await expect(received).resolves.toEqual({
      originId: null,
      projectId: project.id,
    })
  })

  test('lets a member into any project of their workspace', async () => {
    const team = await createTeam()
    const project = await createProject(team, 'TWO')
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)
    const socket = await connect(member.token)

    await joinProject(socket, project.id)
  })

  test('refuses a project of another workspace', async () => {
    const team = await createTeam()
    const project = await createProject(team, 'TRE')
    const otherTeam = await createTeam()
    const socket = await connect(otherTeam.owner.token)

    expect(await isProjectRefused(socket, project.id)).toBe(true)

    app.get(RealtimeService).publishResync(project.id)

    expect(await receivesNothing(socket, SOCKET_EVENT.PROJECT_RESYNC)).toBe(true)
  })

  test('lets a guest into their project only', async () => {
    const team = await createTeam()
    const own = await createProject(team, 'OWN')
    const other = await createProject(team, 'OTH')
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)
    await addGuest(team, 'OWN', guest)
    const socket = await connect(guest.token)

    expect(await isProjectRefused(socket, other.id)).toBe(true)
    await joinProject(socket, own.id)
  })

  test.each([
    ['an unknown project', { projectId: crypto.randomUUID() }],
    ['a key instead of an id', { projectId: 'ONE' }],
    ['a workspace id as the key', { workspaceId: crypto.randomUUID() }],
    ['no payload', undefined],
  ])('refuses %s without saying more', async (_name, payload) => {
    const socket = await connect((await registerUser()).token)

    expect(await isRefused(socket, SOCKET_EVENT.JOIN_PROJECT, payload)).toBe(true)
  })
})

describe('several API instances on one Redis', () => {
  test('delivers a send of one instance to a client of the other', async () => {
    const team = await createTeam()
    const project = await createProject(team, 'RED')
    const socket = await connect(team.owner.token)
    await joinProject(socket, project.id)

    const received = receive(socket, SOCKET_EVENT.PROJECT_RESYNC)
    secondApp.get(RealtimeService).publishResync(project.id)

    await expect(received).resolves.toEqual({
      originId: null,
      projectId: project.id,
    })
  })
})

describe('the expiry of the access token', () => {
  function signFor(user: Session, expiresIn: number) {
    return app
      .get(JwtService, { strict: false })
      .sign({ sub: user.id, sid: sessionIdOf(user.token) }, { expiresIn })
  }

  test('says why and closes the socket when its token expires', async () => {
    const user = await registerUser()
    const socket = await connect(signFor(user, 1))

    const ended = next(socket, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closed = whenClosed(socket)

    expect(await ended).toEqual({ reason: SOCKET_DISCONNECT_REASON.TOKEN_EXPIRED })
    expect(await closed).toBe('io server disconnect')
  })

  test('ends at once the socket of a token without an expiry', async () => {
    const user = await registerUser()
    const secret = getEnv(app.get(ConfigService), 'auth.jwtAccessSecret')

    const token = new JwtService({ secret }).sign({
      sub: user.id,
      sid: sessionIdOf(user.token),
    })

    const socket = await openSocket({ token })

    const ended = next(socket, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closed = whenClosed(socket)

    expect(await ended).toEqual({ reason: SOCKET_DISCONNECT_REASON.TOKEN_EXPIRED })
    expect(await closed).toBe('io server disconnect')
  })

  test('leaves a socket with a token that is still valid', async () => {
    const user = await registerUser()
    const socket = await connect(signFor(user, 60))

    await new Promise((resolve) => setTimeout(resolve, 1500))

    expect(socket.connected).toBe(true)
  })
})

describe('disconnectUser', () => {
  test('says why, then closes every socket of the user and no other', async () => {
    const user = await registerUser()
    const other = await registerUser()
    const first = await connect(user.token)
    const second = await connect(user.token)
    const otherSocket = await connect(other.token)

    const ended = next(first, SOCKET_EVENT.SESSION_ENDED, sessionEndedEventSchema)
    const closed = Promise.all([whenClosed(first), whenClosed(second)])

    app.get(RealtimeService).disconnectUser(user.id)

    expect(await ended).toEqual({
      reason: SOCKET_DISCONNECT_REASON.SESSION_REVOKED,
    })
    expect(await closed).toEqual(['io server disconnect', 'io server disconnect'])
    expect(otherSocket.connected).toBe(true)
  })

  test('closes the sockets that are held by another API instance', async () => {
    const user = await registerUser()
    const socket = await connect(user.token, secondApp)

    const closed = whenClosed(socket)

    app.get(RealtimeService).disconnectUser(user.id)

    expect(await closed).toBe('io server disconnect')
  })
})

describe('GET /api/v1/health', () => {
  test('answers ok while the database and Redis are up', async () => {
    const response = await request(server).get('/api/v1/health')

    expect(response.status).toBe(200)
  })
})
