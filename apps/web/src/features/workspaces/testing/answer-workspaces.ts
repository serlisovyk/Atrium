import type { Workspace } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'

const WORKSPACES_PATH = '/api/v1/workspaces'

export function answerWorkspaces(
  request: Request,
  workspaces: readonly Workspace[],
  lastWorkspaceSlug: string | null = null,
) {
  const { pathname } = new URL(request.url)

  if (!pathname.startsWith(WORKSPACES_PATH)) return

  if (request.method !== 'GET') return

  if (pathname === WORKSPACES_PATH) {
    return Response.json({ workspaces, lastWorkspaceSlug })
  }

  const slug = decodeURIComponent(pathname.slice(WORKSPACES_PATH.length + 1))
  const workspace = workspaces.find((candidate) => candidate.slug === slug)

  if (!workspace) return errorResponse(404, 'NOT_FOUND')

  return Response.json({ workspace })
}
