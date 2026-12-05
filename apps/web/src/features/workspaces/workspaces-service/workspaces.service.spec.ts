import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SECOND_WORKSPACE, WORKSPACE } from '@shared/testing/workspace.fixture'
import { workspacesService } from './workspaces.service'

describe('workspacesService', () => {
  test('list gets the workspaces and the last opened slug', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({
        workspaces: [WORKSPACE, SECOND_WORKSPACE],
        lastWorkspaceSlug: 'study-group',
      }),
    )

    await expect(workspacesService.list()).resolves.toEqual({
      workspaces: [WORKSPACE, SECOND_WORKSPACE],
      lastWorkspaceSlug: 'study-group',
    })
    expect(countRequests(fetchMock, '/api/v1/workspaces')).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('open gets one workspace by its slug', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ workspace: WORKSPACE }))

    await expect(workspacesService.open('ada-lab')).resolves.toEqual({
      workspace: WORKSPACE,
    })
    expect(countRequests(fetchMock, '/api/v1/workspaces/ada-lab')).toBe(1)
  })

  test('open encodes the slug into one path segment', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ workspace: WORKSPACE }))

    await workspacesService.open('../auth/me')

    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      '/api/v1/workspaces/..%2Fauth%2Fme',
    )
  })

  test('create posts the request and returns the workspace', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ workspace: WORKSPACE }, { status: 201 }),
    )

    await expect(workspacesService.create({ name: 'Ada Lab' })).resolves.toEqual({
      workspace: WORKSPACE,
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    await expect(request?.json()).resolves.toEqual({ name: 'Ada Lab' })
  })

  test('update patches the request to the workspace and returns it', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ workspace: WORKSPACE }))

    await expect(
      workspacesService.update('ada-lab', { name: 'Ada Lab', slug: 'ada-lab' }),
    ).resolves.toEqual({ workspace: WORKSPACE })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('PATCH')
    expect(new URL(request?.url ?? '').pathname).toBe('/api/v1/workspaces/ada-lab')
    await expect(request?.json()).resolves.toEqual({
      name: 'Ada Lab',
      slug: 'ada-lab',
    })
  })

  test('remove sends the name in the body of a DELETE and accepts an empty answer', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await expect(
      workspacesService.remove('ada-lab', { name: 'Ada Lab' }),
    ).resolves.toBe('')

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('DELETE')
    expect(new URL(request?.url ?? '').pathname).toBe('/api/v1/workspaces/ada-lab')
    await expect(request?.json()).resolves.toEqual({ name: 'Ada Lab' })
  })

  test('rejects an answer that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ workspace: { name: 'Ada Lab' } }))

    await expect(workspacesService.open('ada-lab')).rejects.toThrow()
  })

  test('rejects a 404 with the error of the request', async () => {
    stubFetchHandler(() => Response.json({}, { status: 404 }))

    await expect(workspacesService.open('nope')).rejects.toMatchObject({
      response: { status: 404 },
    })
  })
})
