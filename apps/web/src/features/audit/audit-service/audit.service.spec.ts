import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ACCOUNT_EVENTS, WORKSPACE_EVENTS } from '../testing'
import { auditService } from './audit.service'

function readRequest(fetchMock: ReturnType<typeof stubFetchHandler>) {
  const [request] = fetchMock.mock.calls[0] ?? []

  return {
    method: request?.method,
    pathname: new URL(request?.url ?? '').pathname,
    params: Object.fromEntries(new URL(request?.url ?? '').searchParams),
  }
}

describe('auditService', () => {
  test('listWorkspaceEvents gets a page of the events of the workspace', async () => {
    const answer = { events: WORKSPACE_EVENTS, total: 3, page: 2, pageSize: 20 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(
      auditService.listWorkspaceEvents('ada-lab', { page: 2 }),
    ).resolves.toEqual(answer)

    expect(readRequest(fetchMock)).toEqual({
      method: 'GET',
      pathname: '/api/v1/workspaces/ada-lab/audit',
      params: { page: '2' },
    })
  })

  test('listWorkspaceEvents asks for a page size when it is given', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ events: WORKSPACE_EVENTS, total: 3, page: 1, pageSize: 5 }),
    )

    await auditService.listWorkspaceEvents('ada-lab', { page: 1, pageSize: 5 })

    expect(readRequest(fetchMock).params).toEqual({ page: '1', pageSize: '5' })
  })

  test('listAccountEvents gets a page of the events of the accounts', async () => {
    const answer = { events: ACCOUNT_EVENTS, total: 2, page: 1, pageSize: 20 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(auditService.listAccountEvents({ page: 1 })).resolves.toEqual(
      answer,
    )

    expect(readRequest(fetchMock)).toEqual({
      method: 'GET',
      pathname: '/api/v1/admin/audit',
      params: { page: '1' },
    })
  })

  test('sends the search, the types, the author and the days of the workspace log', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ events: [], total: 0, page: 1, pageSize: 20 }),
    )

    await auditService.listWorkspaceEvents('ada-lab', {
      page: 1,
      searchTerm: 'Марта',
      type: 'project_created,project_deleted',
      actorId: 'a-user',
      from: '2026-12-01',
      to: '2026-12-13',
    })

    expect(readRequest(fetchMock).params).toEqual({
      page: '1',
      searchTerm: 'Марта',
      type: 'project_created,project_deleted',
      actorId: 'a-user',
      from: '2026-12-01',
      to: '2026-12-13',
    })
  })

  test('sends the search and the days of the admin audit', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ events: [], total: 0, page: 1, pageSize: 20 }),
    )

    await auditService.listAccountEvents({
      page: 2,
      searchTerm: 'grace',
      from: '2026-12-01',
    })

    expect(readRequest(fetchMock).params).toEqual({
      page: '2',
      searchTerm: 'grace',
      from: '2026-12-01',
    })
  })

  test('rejects an answer that is not a page of events', async () => {
    stubFetchHandler(() => Response.json({ events: [{ type: 'login' }] }))

    await expect(auditService.listAccountEvents({ page: 1 })).rejects.toThrow()
  })
})
