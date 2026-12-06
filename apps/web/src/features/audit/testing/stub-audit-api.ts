import type { AuditEvent, AuditEventsResponse, Workspace } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { answerWorkspaces, WORKSPACE } from '@features/workspaces/testing'
import { ACCOUNT_EVENTS, WORKSPACE_EVENTS } from './audit-event.fixture'

const DEFAULT_PAGE_SIZE = 20

const WORKSPACE_AUDIT_PATH = '/api/v1/workspaces/ada-lab/audit'

const ACCOUNT_AUDIT_PATH = '/api/v1/admin/audit'

interface AuditApiOptions {
  workspace?: Workspace
  workspaceEvents?: readonly AuditEvent[]
  accountEvents?: readonly AuditEvent[]
  isListFailing?: boolean
}

function answerPage(events: readonly AuditEvent[], searchParams: URLSearchParams) {
  const page = Number(searchParams.get('page') ?? 1)
  const pageSize = Number(searchParams.get('pageSize') ?? DEFAULT_PAGE_SIZE)

  const body: AuditEventsResponse = {
    events: events.slice((page - 1) * pageSize, page * pageSize),
    total: events.length,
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
