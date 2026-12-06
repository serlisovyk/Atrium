import { QueryClient } from '@tanstack/react-query'
import { isRedirect } from '@tanstack/react-router'
import { afterEach, describe, expect, test } from 'vitest'
import { openSession } from '@features/auth'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { useAuthStore } from '@shared/session'
import { countRequests } from '@shared/testing/count-requests'
import { stubInviteLinkApi, INVITE_TOKEN } from '../../testing'
import { redirectInviteMember } from './redirect-invite-member'

const ACCEPT_PATH = `/api/v1/invites/${INVITE_TOKEN}/accept`

function createSignedInClient() {
  const queryClient = new QueryClient()

  openSession(queryClient, AUTH_RESPONSE)

  return queryClient
}

afterEach(() => useAuthStore.getState().clear())

describe('redirectInviteMember', () => {
  test('sends a member of a spent link to the workspace', async () => {
    stubInviteLinkApi({ isLinkActive: false, isMember: true })

    const failure = await redirectInviteMember(
      createSignedInClient(),
      INVITE_TOKEN,
    ).catch((error: unknown) => error)

    expect(isRedirect(failure)).toBe(true)
    expect(failure).toMatchObject({
      options: { to: '/w/$slug', params: { slug: 'ada-lab' }, replace: true },
    })
  })

  test('lets a link that can be used open, and never accepts it', async () => {
    const fetchMock = stubInviteLinkApi({ isMember: true })

    await expect(
      redirectInviteMember(createSignedInClient(), INVITE_TOKEN),
    ).resolves.toBeUndefined()
    expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
  })

  test('lets a dead link open for a visitor who is not a member', async () => {
    const fetchMock = stubInviteLinkApi({ isLinkActive: false })

    await expect(
      redirectInviteMember(createSignedInClient(), INVITE_TOKEN),
    ).resolves.toBeUndefined()
    expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(1)
  })

  test('lets the page open when the check or the join fails any other way', async () => {
    stubInviteLinkApi({ isLinkActive: false, acceptFailure: 'broken' })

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
    expect(countRequests(fetchMock, `/api/v1/invites/${INVITE_TOKEN}`)).toBe(0)
  })
})
