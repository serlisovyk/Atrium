import request from 'supertest'
import type { App } from 'supertest/types'
import {
  projectResponseSchema,
  taskResponseSchema,
  type CreateTaskRequest,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import type { Session, Team } from './integration'
import { WORKSPACES_PATH } from './requests'

export const WATCH_KEY = 'WEB'

export function workspacePath(team: Pick<Team, 'slug'>, suffix: string) {
  return `${WORKSPACES_PATH}/${team.slug}${suffix}`
}

export function taskPath(
  team: Pick<Team, 'slug'>,
  number: number,
  suffix = '',
  key = WATCH_KEY,
) {
  return workspacePath(team, `/projects/${key}/tasks/${number}${suffix}`)
}

export function callAs(
  server: App,
  method: 'get' | 'put' | 'post' | 'patch' | 'delete',
  { token }: Session,
  path: string,
) {
  return request(server)[method](path).set('Authorization', `Bearer ${token}`)
}

export async function createProject(server: App, team: Team, key = WATCH_KEY) {
  const response = await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, '/projects'),
  ).send({ name: `Project ${key}`, key })

  return projectResponseSchema.parse(response.body).project
}

export async function createTask(
  server: App,
  team: Team,
  as: Session,
  body: Partial<CreateTaskRequest> = {},
  key = WATCH_KEY,
) {
  const response = await callAs(
    server,
    'post',
    as,
    workspacePath(team, `/projects/${key}/tasks`),
  ).send({ title: 'Fix the login', ...body })

  return taskResponseSchema.parse(response.body).task
}

export async function addGuest(
  server: App,
  team: Team,
  guest: Session,
  key = WATCH_KEY,
) {
  await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, `/projects/${key}/guests`),
  ).send({ userId: guest.id })
}

export async function watchRowOf(
  prisma: PrismaService,
  taskId: string,
  { id }: Session,
) {
  return prisma.db.taskWatcher.findUnique({
    where: { taskId_userId: { taskId, userId: id } },
  })
}

export async function watcherIdsOf(prisma: PrismaService, taskId: string) {
  const rows = await prisma.db.taskWatcher.findMany({
    where: { taskId, unwatchedAt: null },
    select: { userId: true },
  })

  return rows.map(({ userId }) => userId).toSorted()
}
