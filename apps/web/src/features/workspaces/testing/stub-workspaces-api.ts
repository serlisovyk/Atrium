import type { Workspace } from '@atrium/shared'
import { answerWorkspaces } from './answer-workspaces'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { SECOND_WORKSPACE, WORKSPACE } from './workspace.fixture'

export function stubWorkspacesApi(
  workspaces: readonly Workspace[] = [WORKSPACE, SECOND_WORKSPACE],
  lastWorkspaceSlug: string | null = null,
) {
  return stubFetchHandler(
    (request) =>
      answerWorkspaces(request, workspaces, lastWorkspaceSlug) ??
      Response.json({}, { status: 401 }),
  )
}
