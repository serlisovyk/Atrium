import { QueryClient } from '@tanstack/react-query'
import { isRedirect } from '@tanstack/react-router'
import { afterEach, describe, expect, test } from 'vitest'
import { openSession } from '@features/auth'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { useAuthStore } from '@shared/session'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { stubInviteLinkApi, INVITE_TOKEN } from '../../testing'
import { redirectInviteMember } from './redirect-invite-member'

const PREVIEW_PATH = `/api/v1/invites/${INVITE_TOKEN}`

const ACCEPT_PATH = `${PREVIEW_PATH}/accept`

function createSignedInClient() {
  const queryClient = new QueryClient()

  openSession(queryClient, AUTH_RESPONSE)

  return queryClient
}

afterEach(() => useAuthStore.getState().clear())

describe('redirectInviteMember', () => {
  test.each([
    ['a spent link', false],
    ['a link that can still be used', true],
  ])('sends a member of %s to the workspace', async (_label, isLinkActive) => {
    const fetchMock = stubInviteLinkApi({ isLinkActive, isMember: true })

    const failure = await redirectInviteMember(
      createSignedInClient(),
      INVITE_TOKEN,
    ).catch((error: unknown) => error)

    expect(isRedirect(failure)).toBe(true)
    expect(failure).toMatchObject({
      options: {
        to: '/workspaces/$slug',
        params: { slug: 'ada-lab' },
        replace: true,
      },
    })
    expect(countRequests(fetchMock, PREVIEW_PATH)).toBe(1)
    expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
  })

  test('lets a link that can be used open for a visitor who is not a member', async () => {
    const fetchMock = stubInviteLinkApi()

    await expect(
      redirectInviteMember(createSignedInClient(), INVITE_TOKEN),
    ).resolves.toBeUndefined()
    expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
  })

  test('lets a dead link open for a visitor who is not a member, and never accepts it', async () => {
    const fetchMock = stubInviteLinkApi({ isLinkActive: false })

    await expect(
      redirectInviteMember(createSignedInClient(), INVITE_TOKEN),
    ).resolves.toBeUndefined()
    expect(countRequests(fetchMock, PREVIEW_PATH)).toBe(1)
    expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
  })

  test('lets the page open when the check fails', async () => {
    stubFetchHandler(() => errorResponse(500, 'INTERNAL'))

    await expect(
      redirectInviteMember(createSignedInClient(), INVITE_TOKEN),
    ).resolves.toBeUndefined()
  })

  test('asks nothing of the link for a guest', async () => {
    const fetchMock = stubInviteLinkApi({ isLinkActive: false })

    await expect(
      redirectInviteMember(new QueryClient(), INVITE_TOKEN),
    ).resolves.toBeUndefined()
    expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
    expect(countRequests(fetchMock, PREVIEW_PATH)).toBe(0)
  })
})
