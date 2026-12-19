import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { ADMIN_PROJECT_MEMBER, MEMBERS, REGULAR_MEMBER } from '../testing'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { WORKSPACE } from '@features/workspaces/testing'
import { membersService } from './members.service'

const MEMBERS_PATH = '/api/v1/workspaces/ada-lab/members'

describe('membersService', () => {
  test('list gets the members of the workspace', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ members: MEMBERS }))

    await expect(membersService.list('ada-lab')).resolves.toEqual({
      members: MEMBERS,
    })
    expect(countRequests(fetchMock, MEMBERS_PATH)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('list encodes the slug into one path segment', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ members: MEMBERS }))

    await membersService.list('../auth/me')

    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      '/api/v1/workspaces/..%2Fauth%2Fme/members',
    )
  })

  test('listOfProject gets the people of a project, searching by the typed name', async () => {
    const answer = { members: [ADMIN_PROJECT_MEMBER], nextCursor: null }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(
      membersService.listOfProject('ada-lab', 'WEB', 'Gra'),
    ).resolves.toEqual(answer)

    const url = new URL(fetchMock.mock.calls[0]?.[0].url ?? '')

    expect(url.pathname).toBe('/api/v1/workspaces/ada-lab/projects/WEB/members')
    expect(url.searchParams.get('query')).toBe('Gra')
  })

  test('listOfProject sends no query for an empty search', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ members: [], nextCursor: null }),
    )

    await membersService.listOfProject('ada-lab', 'WEB', '')

    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').search).toBe('')
  })

  test('listOfProject sends the cursor of the page it asks for', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ members: [], nextCursor: null }),
    )

    await membersService.listOfProject(
      'ada-lab',
      'WEB',
      'Gra',
      ADMIN_PROJECT_MEMBER.userId,
    )

    const { searchParams } = new URL(fetchMock.mock.calls[0]?.[0].url ?? '')

    expect(searchParams.get('cursor')).toBe(ADMIN_PROJECT_MEMBER.userId)
    expect(searchParams.get('query')).toBe('Gra')
  })

  test('changeRole patches the role of one member and returns the member', async () => {
    const guest = { ...REGULAR_MEMBER, role: 'guest' }
    const fetchMock = stubFetchHandler(() => Response.json({ member: guest }))

    await expect(
      membersService.changeRole('ada-lab', REGULAR_MEMBER.userId, { role: 'guest' }),
    ).resolves.toEqual({ member: guest })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('PATCH')
    expect(new URL(request?.url ?? '').pathname).toBe(
      `${MEMBERS_PATH}/${REGULAR_MEMBER.userId}`,
    )
    await expect(request?.json()).resolves.toEqual({ role: 'guest' })
  })

  test('remove deletes one member', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await membersService.remove('ada-lab', REGULAR_MEMBER.userId)

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('DELETE')
    expect(new URL(request?.url ?? '').pathname).toBe(
      `${MEMBERS_PATH}/${REGULAR_MEMBER.userId}`,
    )
  })

  test('leave deletes the membership of the caller', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await membersService.leave('ada-lab')

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('DELETE')
    expect(new URL(request?.url ?? '').pathname).toBe(`${MEMBERS_PATH}/me`)
  })

  test('leave rejects the 409 of the owner with the error of the request', async () => {
    stubFetchHandler(() => Response.json({}, { status: 409 }))

    await expect(membersService.leave('ada-lab')).rejects.toMatchObject({
      response: { status: 409 },
    })
  })

  test('transfer posts the new owner to the workspace and returns it', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ workspace: WORKSPACE }))

    await expect(
      membersService.transfer('ada-lab', { userId: REGULAR_MEMBER.userId }),
    ).resolves.toEqual({ workspace: WORKSPACE })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(new URL(request?.url ?? '').pathname).toBe(
      '/api/v1/workspaces/ada-lab/transfer',
    )
    await expect(request?.json()).resolves.toEqual({ userId: REGULAR_MEMBER.userId })
  })

  test('rejects an answer that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ members: [{ name: 'Ada' }] }))

    await expect(membersService.list('ada-lab')).rejects.toThrow()
  })
})
