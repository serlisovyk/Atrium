import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { MEMBERS } from '@shared/testing/member.fixture'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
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

  test('rejects an answer that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ members: [{ name: 'Ada' }] }))

    await expect(membersService.list('ada-lab')).rejects.toThrow()
  })
})
