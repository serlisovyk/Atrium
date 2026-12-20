import { AUTH_RESPONSE } from '@features/auth/testing'
import { MEMBERS } from '@features/members/testing'
import { WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { INVITE_PREVIEW } from './invite.fixture'

const INVITE_LINK_PATH_PATTERN = /^\/api\/v1\/invites\/[^/]+(\/accept)?$/
const MEMBERS_PATH = '/api/v1/workspaces/ada-lab/members'
const REFRESH_PATH = '/api/v1/auth/refresh'

interface InviteLinkApiOptions {
  isLinkActive?: boolean
  isMember?: boolean
  acceptFailure?: 'dead' | 'broken' | 'full'
}

export function stubInviteLinkApi(options: InviteLinkApiOptions = {}) {
  const { isLinkActive = true, isMember = false, acceptFailure } = options

  let hasJoined = isMember

  let isLinkDead = !isLinkActive

  return stubFetchHandler((request) => {
    const { pathname } = new URL(request.url)
    const linkMatch = INVITE_LINK_PATH_PATTERN.exec(pathname)

    if (linkMatch && request.method === 'GET') {
      if (isMember) {
        return Response.json({ ...INVITE_PREVIEW, workspaceSlug: WORKSPACE.slug })
      }

      if (isLinkDead) return errorResponse(404, 'NOT_FOUND')

      return Response.json(INVITE_PREVIEW)
    }

    if (linkMatch) {
      if (acceptFailure === 'dead') {
        isLinkDead = true

        return errorResponse(404, 'NOT_FOUND')
      }

      if (acceptFailure === 'broken') return errorResponse(500, 'INTERNAL')

      if (acceptFailure === 'full') {
        return errorResponse(409, 'WORKSPACE_MEMBERS_LIMIT')
      }

      if (!isMember && isLinkDead) return errorResponse(404, 'NOT_FOUND')

      hasJoined = true

      return Response.json({ workspaceSlug: WORKSPACE.slug })
    }

    if (pathname === MEMBERS_PATH) return Response.json({ members: MEMBERS })

    const visibleWorkspaces = hasJoined ? [WORKSPACE] : []
    const workspaceAnswer = answerWorkspaces(request, visibleWorkspaces)

    if (workspaceAnswer) return workspaceAnswer

    const isSignIn =
      request.method === 'POST' && pathname.startsWith('/api/v1/auth/')

    if (isSignIn && pathname !== REFRESH_PATH) return Response.json(AUTH_RESPONSE)

    return Response.json({}, { status: 401 })
  })
}
