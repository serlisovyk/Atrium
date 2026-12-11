import { randomUUID } from 'node:crypto'
import type { APIRequest, APIRequestContext } from '@playwright/test'

const SEED_API_ORIGIN = `http://[::1]:${process.env.E2E_API_PORT ?? '3100'}`
const PROJECT_KEY = 'BRD'

export const BOARD_NAMES = {
  owner: 'Ada Board',
  member: 'Grace Board',
  task: 'Move me',
  from: 'Backlog',
  to: 'To do',
} as const

export interface SeededBoard {
  boardPath: string
  owner: { email: string; password: string }
  member: { email: string; password: string }
}

interface Session {
  api: APIRequestContext
  email: string
  password: string
}

async function post<T>(
  api: APIRequestContext,
  path: string,
  data: object,
): Promise<T> {
  const response = await api.post(path, { data })

  if (!response.ok()) {
    throw new Error(
      `POST ${path} answered ${response.status()}: ${await response.text()}`,
    )
  }

  return (await response.json()) as T
}

async function register(
  factory: APIRequest,
  name: string,
  id: string,
): Promise<Session> {
  const email = `${name.split(' ')[0]?.toLowerCase()}-${id}@example.com`
  const password = `pw-${id}`

  const anonymous = await factory.newContext({ baseURL: SEED_API_ORIGIN })
  const { accessToken } = await post<{ accessToken: string }>(
    anonymous,
    '/api/v1/auth/register',
    { name, email, password },
  )

  await anonymous.dispose()

  const api = await factory.newContext({
    baseURL: SEED_API_ORIGIN,
    extraHTTPHeaders: { Authorization: `Bearer ${accessToken}` },
  })

  return { api, email, password }
}

/**
 * Prepares through the API, never the UI: an owner and a member of one workspace, a project with
 * its default statuses and one task in the first of them. It calls the API at the IPv6 loopback,
 * while the browser's traffic reaches it through the web server at the IPv4 one: the registration
 * limit is per address, and the other scenarios have spent the browser's.
 */
export async function seedBoard(factory: APIRequest): Promise<SeededBoard> {
  const id = randomUUID()

  const owner = await register(factory, BOARD_NAMES.owner, id)
  const member = await register(factory, BOARD_NAMES.member, id)

  const { workspace } = await post<{ workspace: { slug: string } }>(
    owner.api,
    '/api/v1/workspaces',
    { name: `Board ${id.slice(0, 8)}` },
  )
  const projectPath = `/api/v1/workspaces/${workspace.slug}/projects`

  await post(owner.api, projectPath, { name: 'Board', key: PROJECT_KEY })
  await post(owner.api, `${projectPath}/${PROJECT_KEY}/tasks`, {
    title: BOARD_NAMES.task,
  })

  const { token } = await post<{ token: string }>(
    owner.api,
    `/api/v1/workspaces/${workspace.slug}/invites`,
    { role: 'member' },
  )

  await post(member.api, `/api/v1/invites/${token}/accept`, {})

  await Promise.all([owner.api.dispose(), member.api.dispose()])

  return {
    boardPath: `/workspaces/${workspace.slug}/projects/${PROJECT_KEY}`,
    owner: { email: owner.email, password: owner.password },
    member: { email: member.email, password: member.password },
  }
}
