import {
  updateMemberRequestSchema,
  type Invite,
  type Member,
  type Workspace,
} from '@atrium/shared'
import { answerInvites, matchInvitesPath } from './answer-invites'
import { WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { errorResponse } from '@shared/testing/error-response'
import { MEMBERS } from '@features/members/testing'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

const MEMBERS_PATH_PATTERN = /^\/api\/v1\/workspaces\/[^/]+\/members(?:\/([^/]+))?$/

const OWN_MEMBERSHIP = 'me'

const OWN_USER_ID = MEMBERS[0]?.userId

export function stubMembersApi(
  workspace: Workspace = WORKSPACE,
  initialMembers: readonly Member[] = MEMBERS,
  initialInvites: readonly Invite[] = [],
) {
  let members = [...initialMembers]
  const invites = [...initialInvites]
  let hasLeft = false
  let isListFailing = false
  let isInvitesFailing = false

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)
    const invitesMatch = matchInvitesPath(pathname)

    if (invitesMatch) {
      return answerInvites(request, invites, invitesMatch, isInvitesFailing)
    }

    const match = MEMBERS_PATH_PATTERN.exec(pathname)

    if (!match) {
      const visibleWorkspaces = hasLeft ? [] : [workspace]

      return (
        answerWorkspaces(request, visibleWorkspaces) ??
        Response.json({}, { status: 401 })
      )
    }

    const [, target] = match

    if (request.method === 'GET' && isListFailing) {
      return errorResponse(500, 'INTERNAL')
    }

    if (request.method === 'GET') return Response.json({ members })

    if (target === OWN_MEMBERSHIP || target === OWN_USER_ID) {
      hasLeft = true

      return new Response(null, { status: 204 })
    }

    const member = members.find(({ userId }) => userId === target)

    if (!member) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'DELETE') {
      members = members.filter(({ userId }) => userId !== target)

      return new Response(null, { status: 204 })
    }

    const { role } = updateMemberRequestSchema.parse(await request.clone().json())
    const updatedMember = { ...member, role }

    members = members.map((current) =>
      current.userId === target ? updatedMember : current,
    )

    return Response.json({ member: updatedMember })
  })

  const setIsListFailing = (isFailing: boolean) => {
    isListFailing = isFailing
  }

  const setIsInvitesFailing = (isFailing: boolean) => {
    isInvitesFailing = isFailing
  }

  return { fetchMock, setIsListFailing, setIsInvitesFailing }
}
