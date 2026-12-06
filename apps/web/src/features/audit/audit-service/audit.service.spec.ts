import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ACCOUNT_EVENTS, WORKSPACE_EVENTS } from '../testing'
import { auditService } from './audit.service'

function readRequest(fetchMock: ReturnType<typeof stubFetchHandler>) {
  const [request] = fetchMock.mock.calls[0] ?? []

  return {
    method: request?.method,
    pathname: new URL(request?.url ?? '').pathname,
    page: new URL(request?.url ?? '').searchParams.get('page'),
    pageSize: new URL(request?.url ?? '').searchParams.get('pageSize'),
  }
}

describe('auditService', () => {
  test('listWorkspaceEvents gets a page of the events of the workspace', async () => {
    const answer = { events: WORKSPACE_EVENTS, total: 3, page: 2, pageSize: 20 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(auditService.listWorkspaceEvents('ada-lab', 2)).resolves.toEqual(
      answer,
    )

    expect(readRequest(fetchMock)).toEqual({
      method: 'GET',
      pathname: '/api/v1/workspaces/ada-lab/audit',
      page: '2',
      pageSize: null,
    })
  })

  test('listWorkspaceEvents asks for a page size when it is given', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ events: WORKSPACE_EVENTS, total: 3, page: 1, pageSize: 5 }),
    )

    await auditService.listWorkspaceEvents('ada-lab', 1, 5)

    expect(readRequest(fetchMock)).toMatchObject({ page: '1', pageSize: '5' })
  })

  test('listAccountEvents gets a page of the events of the accounts', async () => {
    const answer = { events: ACCOUNT_EVENTS, total: 2, page: 1, pageSize: 20 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(auditService.listAccountEvents(1)).resolves.toEqual(answer)

    expect(readRequest(fetchMock)).toEqual({
      method: 'GET',
      pathname: '/api/v1/admin/audit',
      page: '1',
      pageSize: null,
    })
  })

  test('rejects an answer that is not a page of events', async () => {
    stubFetchHandler(() => Response.json({ events: [{ type: 'login' }] }))

    await expect(auditService.listAccountEvents(1)).rejects.toThrow()
  })
})
