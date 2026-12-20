import type { App } from 'supertest/types'
import {
  projectResponseSchema,
  taskResponseSchema,
  type CreateTaskRequest,
} from '@atrium/shared'
import { PROJECT_KEY } from '@tests/support/constants'
import { callAs } from '@tests/support/http/call-as'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'
import type { Session, Team } from './types'

export function workspacePath(team: Pick<Team, 'slug'>, suffix: string) {
  return `${WORKSPACES_PATH}/${team.slug}${suffix}`
}

export function taskPath(
  team: Pick<Team, 'slug'>,
  number: number,
  suffix = '',
  key = PROJECT_KEY,
) {
  return workspacePath(team, `/projects/${key}/tasks/${number}${suffix}`)
}

export async function createProject(server: App, team: Team, key = PROJECT_KEY) {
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
  key = PROJECT_KEY,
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
  key = PROJECT_KEY,
) {
  await callAs(
    server,
    'post',
    team.owner,
    workspacePath(team, `/projects/${key}/guests`),
  ).send({ userId: guest.id })
}
