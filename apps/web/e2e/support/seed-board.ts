import { randomUUID } from 'node:crypto'
import type { APIRequest, APIRequestContext } from '@playwright/test'
import type { ZodType } from 'zod'
import {
  authResponseSchema,
  createInviteResponseSchema,
  workspaceResponseSchema,
} from '@atrium/shared'

const SEED_API_ORIGIN = `http://[::1]:${process.env.E2E_API_PORT ?? '3100'}`
const PROJECT_KEY = 'BRD'

export const BOARD_NAMES = {
  owner: 'Ada Board',
  member: 'Grace Board',
  task: 'Move me',
  from: 'Беклог',
  to: 'До виконання',
} as const

export interface Credentials {
  email: string
  password: string
}

export interface SeededBoard {
  boardPath: string
  owner: Credentials
  member: Credentials
}

interface Session {
  api: APIRequestContext
  credentials: Credentials
}

async function send(api: APIRequestContext, path: string, data: object) {
  const response = await api.post(path, { data })

  if (!response.ok()) {
    throw new Error(
      `POST ${path} answered ${response.status()}: ${await response.text()}`,
    )
  }

  const body: unknown = await response.json()

  return body
}

async function post<T>(
  api: APIRequestContext,
  path: string,
  data: object,
  schema: ZodType<T>,
): Promise<T> {
  return schema.parse(await send(api, path, data))
}

async function register(
  factory: APIRequest,
  name: string,
  id: string,
): Promise<Session> {
  const credentials: Credentials = {
    email: `${name.split(' ')[0]?.toLowerCase()}-${id}@example.com`,
    password: `pw-${id}`,
  }

  const anonymous = await factory.newContext({ baseURL: SEED_API_ORIGIN })
  const { accessToken } = await post(
    anonymous,
    '/api/v1/auth/register',
    { name, ...credentials },
    authResponseSchema,
  )

  await anonymous.dispose()

  const api = await factory.newContext({
    baseURL: SEED_API_ORIGIN,
    extraHTTPHeaders: { Authorization: `Bearer ${accessToken}` },
  })

  return { api, credentials }
}

export async function seedBoard(factory: APIRequest): Promise<SeededBoard> {
  const id = randomUUID()

  const owner = await register(factory, BOARD_NAMES.owner, id)
  const member = await register(factory, BOARD_NAMES.member, id)

  const { workspace } = await post(
    owner.api,
    '/api/v1/workspaces',
    { name: `Board ${id.slice(0, 8)}` },
    workspaceResponseSchema,
  )
  const projectPath = `/api/v1/workspaces/${workspace.slug}/projects`

  await send(owner.api, projectPath, { name: 'Board', key: PROJECT_KEY })
  await send(owner.api, `${projectPath}/${PROJECT_KEY}/tasks`, {
    title: BOARD_NAMES.task,
  })

  const { token } = await post(
    owner.api,
    `/api/v1/workspaces/${workspace.slug}/invites`,
    { role: 'member' },
    createInviteResponseSchema,
  )

  await send(member.api, `/api/v1/invites/${token}/accept`, {})

  await Promise.all([owner.api.dispose(), member.api.dispose()])

  return {
    boardPath: `/workspaces/${workspace.slug}/projects/${PROJECT_KEY}`,
    owner: owner.credentials,
    member: member.credentials,
  }
}
