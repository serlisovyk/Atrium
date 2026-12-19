import type {
  AuditEvent,
  AuditEventsResponse,
  Member,
  Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { MEMBERS } from '@features/members/testing'
import { answerWorkspaces, WORKSPACE } from '@features/workspaces/testing'
import { ACCOUNT_EVENTS, WORKSPACE_EVENTS } from './audit-event.fixture'

const DEFAULT_PAGE_SIZE = 20

const WORKSPACE_AUDIT_PATH = '/api/v1/workspaces/ada-lab/audit'

const ACCOUNT_AUDIT_PATH = '/api/v1/admin/audit'

const MEMBERS_PATH = '/api/v1/workspaces/ada-lab/members'

const DAY_MS = 86_400_000

interface AuditApiOptions {
  workspace?: Workspace
  workspaceEvents?: readonly AuditEvent[]
  accountEvents?: readonly AuditEvent[]
  members?: readonly Member[]
  isListFailing?: boolean
}

function matchesText(event: AuditEvent, text: string) {
  const { actor, target, details } = event

  const haystack = [actor?.name, actor?.email, target?.name, target?.email]
    .concat(JSON.stringify(details))
    .join(' ')
    .toLowerCase()

  return haystack.includes(text.toLowerCase())
}

function matchesFilters(event: AuditEvent, searchParams: URLSearchParams) {
  const text = searchParams.get('searchTerm')
  const types = searchParams.get('type')?.split(',')
  const actorId = searchParams.get('actorId')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const time = Date.parse(event.createdAt)

  if (text && !matchesText(event, text)) return false

  if (types && !types.includes(event.type)) return false

  if (actorId && event.actor?.id !== actorId) return false

  if (from && time < Date.parse(from)) return false

  return !to || time < Date.parse(to) + DAY_MS
}

function answerPage(events: readonly AuditEvent[], searchParams: URLSearchParams) {
  const page = Number(searchParams.get('page') ?? 1)
  const pageSize = Number(searchParams.get('pageSize') ?? DEFAULT_PAGE_SIZE)

  const matching = events.filter((event) => matchesFilters(event, searchParams))

  const body: AuditEventsResponse = {
    events: matching.slice((page - 1) * pageSize, page * pageSize),
    total: matching.length,
    page,
    pageSize,
  }

  return Response.json(body)
}

export function answerWorkspaceAudit(
  request: Request,
  events: readonly AuditEvent[],
) {
  const { pathname, searchParams } = new URL(request.url)

  if (pathname !== WORKSPACE_AUDIT_PATH) return

  return answerPage(events, searchParams)
}

export function stubAuditApi(options: AuditApiOptions = {}) {
  const {
    workspace = WORKSPACE,
    workspaceEvents = WORKSPACE_EVENTS,
    accountEvents = ACCOUNT_EVENTS,
    members = MEMBERS,
  } = options

  let isListFailing = options.isListFailing ?? false

  const fetchMock = stubFetchHandler((request) => {
    const { pathname, searchParams } = new URL(request.url)

    const isAuditPath = [WORKSPACE_AUDIT_PATH, ACCOUNT_AUDIT_PATH].includes(pathname)

    if (isAuditPath && isListFailing) return errorResponse(500, 'INTERNAL')

    if (pathname === WORKSPACE_AUDIT_PATH) {
      return answerPage(workspaceEvents, searchParams)
    }

    if (pathname === ACCOUNT_AUDIT_PATH) {
      return answerPage(accountEvents, searchParams)
    }

    if (pathname === MEMBERS_PATH) return Response.json({ members })

    return (
      answerWorkspaces(request, [workspace]) ?? Response.json({}, { status: 401 })
    )
  })

  return {
    fetchMock,
    setIsListFailing: (value: boolean) => {
      isListFailing = value
    },
  }
}
