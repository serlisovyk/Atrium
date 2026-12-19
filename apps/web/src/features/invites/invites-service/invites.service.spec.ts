import { describe, expect, test } from 'vitest'
import { INVITE_PREVIEW, INVITE_TOKEN, INVITES, SINGLE_USE_INVITE } from '../testing'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { invitesService } from './invites.service'

const INVITES_PATH = '/api/v1/workspaces/ada-lab/invites'

const LINK_PATH = `/api/v1/invites/${INVITE_TOKEN}`

describe('invitesService', () => {
  test('list gets the active invites of the workspace', async () => {
    const answer = { invites: INVITES, total: INVITES.length, page: 2, pageSize: 50 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(invitesService.list('ada-lab', 2)).resolves.toEqual(answer)
    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').search).toBe('?page=2')
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      INVITES_PATH,
    )
  })

  test('create posts the choice and returns the invite with its token', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json(
        { invite: SINGLE_USE_INVITE, token: INVITE_TOKEN },
        { status: 201 },
      ),
    )
    const request = { role: 'member', expiresInDays: 7, maxUses: 1 } as const

    await expect(invitesService.create('ada-lab', request)).resolves.toEqual({
      invite: SINGLE_USE_INVITE,
      token: INVITE_TOKEN,
    })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(sent?.method).toBe('POST')
    expect(new URL(sent?.url ?? '').pathname).toBe(INVITES_PATH)
    await expect(sent?.json()).resolves.toEqual(request)
  })

  test('revoke deletes one invite', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await invitesService.revoke('ada-lab', SINGLE_USE_INVITE.id)

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(sent?.method).toBe('DELETE')
    expect(new URL(sent?.url ?? '').pathname).toBe(
      `${INVITES_PATH}/${SINGLE_USE_INVITE.id}`,
    )
  })

  test('rejects an answer that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ invites: [{ role: 'owner' }] }))

    await expect(invitesService.list('ada-lab', 1)).rejects.toThrow()
  })

  test('preview gets the workspace name and the role of a link by its token', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(INVITE_PREVIEW))

    await expect(invitesService.preview(INVITE_TOKEN)).resolves.toEqual(
      INVITE_PREVIEW,
    )

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(sent?.method).toBe('GET')
    expect(new URL(sent?.url ?? '').pathname).toBe(LINK_PATH)
  })

  test('accept posts to the link and returns the slug of the workspace', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ workspaceSlug: 'ada-lab' }),
    )

    await expect(invitesService.accept(INVITE_TOKEN)).resolves.toEqual({
      workspaceSlug: 'ada-lab',
    })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(sent?.method).toBe('POST')
    expect(new URL(sent?.url ?? '').pathname).toBe(`${LINK_PATH}/accept`)
  })

  test('accept rejects an answer without a valid slug', async () => {
    stubFetchHandler(() => Response.json({ workspaceSlug: 'Not A Slug' }))

    await expect(invitesService.accept(INVITE_TOKEN)).rejects.toThrow()
  })
})
