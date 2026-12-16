import {
  banUserRequestSchema,
  type AdminJob,
  type AdminUser,
  type AdminUsersResponse,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ADMIN_JOBS } from './admin-job.fixture'
import { ADMIN_USERS } from './admin-user.fixture'

const PAGE_SIZE = 20

const ME_PATH = '/api/v1/auth/me'

const USERS_PATH = '/api/v1/admin/users'

const ADMIN_PATH = '/api/v1/admin'

const JOBS_PATH = '/api/v1/admin/jobs'

const JOB_RUN_PATTERN = /^\/api\/v1\/admin\/jobs\/([^/]+)\/run$/

const USER_ACTION_PATTERN =
  /^\/api\/v1\/admin\/users\/([^/]+)\/(ban|unban|reset-link)$/

export const RESET_LINK_TOKEN = 'reset-token-1'

export const RESET_LINK_EXPIRES_AT = '2026-12-07T10:00:00.000Z'

interface AdminApiOptions {
  users?: readonly AdminUser[]
  jobs?: readonly AdminJob[]
  isServerAdmin?: boolean
}

async function applyAction(
  user: AdminUser,
  name: string | undefined,
  request: Request,
) {
  if (name !== 'ban') return { ...user, bannedAt: null, banReason: null }

  const { reason } = banUserRequestSchema.parse(await request.json())

  return { ...user, bannedAt: '2026-12-06T12:00:00.000Z', banReason: reason }
}

export function stubAdminApi(options: AdminApiOptions = {}) {
  const {
    users: initialUsers = ADMIN_USERS,
    jobs: initialJobs = ADMIN_JOBS,
    isServerAdmin = true,
  } = options

  let users = [...initialUsers]
  let jobs = [...initialJobs]
  let isListFailing = false
  let runStatus = 202

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname, searchParams } = new URL(request.url)

    if (pathname === ME_PATH) {
      return Response.json({ user: AUTH_RESPONSE.user, isServerAdmin })
    }

    if (!isServerAdmin && pathname.startsWith(ADMIN_PATH)) {
      return errorResponse(404, 'NOT_FOUND')
    }

    if (pathname === JOBS_PATH) {
      if (isListFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ jobs })
    }

    const jobRun = JOB_RUN_PATTERN.exec(pathname)

    if (jobRun) {
      if (runStatus === 409) return errorResponse(409, 'CONFLICT')
      if (runStatus !== 202) return errorResponse(500, 'INTERNAL')

      return Response.json(
        { queue: 'maintenance', name: jobRun[1] },
        { status: 202 },
      )
    }

    if (pathname === USERS_PATH) {
      if (isListFailing) return errorResponse(500, 'INTERNAL')

      const searchTerm = (searchParams.get('searchTerm') ?? '').toLowerCase()
      const page = Number(searchParams.get('page') ?? 1)

      const found = users.filter(({ name, email }) => {
        return `${name} ${email}`.toLowerCase().includes(searchTerm)
      })

      const body: AdminUsersResponse = {
        users: found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
        total: found.length,
        page,
        pageSize: PAGE_SIZE,
      }

      return Response.json(body)
    }

    const action = USER_ACTION_PATTERN.exec(pathname)

    if (!action) return Response.json({}, { status: 401 })

    const [, id, name] = action

    const user = users.find((candidate) => candidate.id === id)

    if (!user) return errorResponse(404, 'NOT_FOUND')

    if (name === 'reset-link') {
      return Response.json(
        { token: RESET_LINK_TOKEN, expiresAt: RESET_LINK_EXPIRES_AT },
        { status: 201 },
      )
    }

    const updated = await applyAction(user, name, request)

    users = users.map((candidate) => (candidate.id === id ? updated : candidate))

    return Response.json({ user: updated })
  })

  return {
    fetchMock,
    setIsListFailing: (value: boolean) => {
      isListFailing = value
    },
    setJobs: (value: readonly AdminJob[]) => {
      jobs = [...value]
    },
    setRunStatus: (value: number) => {
      runStatus = value
    },
  }
}
