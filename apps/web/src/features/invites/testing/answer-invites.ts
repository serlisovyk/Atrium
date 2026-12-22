import { createInviteRequestSchema, type Invite } from '@atrium/shared'
import { INVITE_TOKEN } from './invite.fixture'
import { errorResponse } from '@shared/testing/error-response'
import { OWNER_MEMBER } from '@features/members/testing'

const INVITES_PATH_PATTERN = /^\/api\/v1\/workspaces\/[^/]+\/invites(?:\/([^/]+))?$/

const DAY_IN_MS = 24 * 60 * 60 * 1000

export function matchInvitesPath(pathname: string) {
  return INVITES_PATH_PATTERN.exec(pathname)
}

export async function answerInvites(
  request: Request,
  invites: Invite[],
  [, target]: RegExpExecArray,
  isListFailing = false,
) {
  if (request.method === 'GET' && isListFailing) {
    return errorResponse(500, 'INTERNAL')
  }

  if (request.method === 'GET') {
    const { searchParams } = new URL(request.url)

    const page = Number(searchParams.get('page') ?? 1)

    const pageSize = Number(searchParams.get('pageSize') ?? 50)

    return Response.json({
      invites: invites.slice((page - 1) * pageSize, page * pageSize),
      total: invites.length,
      page,
      pageSize,
    })
  }

  if (request.method === 'POST') {
    const { role, expiresInDays, maxUses } = createInviteRequestSchema.parse(
      await request.clone().json(),
    )
    const now = Date.now()
    const invite: Invite = {
      id: crypto.randomUUID(),
      role,
      expiresAt: new Date(now + expiresInDays * DAY_IN_MS).toISOString(),
      maxUses,
      usedCount: 0,
      createdAt: new Date(now).toISOString(),
      createdBy: {
        id: OWNER_MEMBER.userId,
        name: OWNER_MEMBER.name,
        avatarUrl: null,
      },
    }

    invites.push(invite)

    return Response.json({ invite, token: INVITE_TOKEN }, { status: 201 })
  }

  const index = invites.findIndex(({ id }) => id === target)

  if (index === -1) return errorResponse(404, 'NOT_FOUND')

  invites.splice(index, 1)

  return new Response(null, { status: 204 })
}
