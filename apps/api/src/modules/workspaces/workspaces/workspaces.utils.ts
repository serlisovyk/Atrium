import { NotFoundException } from '@nestjs/common'
import {
  SLUG_MAX_LENGTH,
  toSlug,
  truncateSlug,
  type Workspace,
  type WorkspaceRole,
} from '@atrium/shared'
import type { WorkspaceContext, WorkspaceRow } from '@modules/workspaces/access'
import {
  DEFAULT_SLUG,
  FIRST_SLUG_ATTEMPT,
  WORKSPACE_NOT_FOUND_MESSAGE,
} from './workspaces.constants'
import type { WorkspaceRequest } from './workspaces.types'

export function toSlugBase(name: string): string {
  return toSlug(name) || DEFAULT_SLUG
}

export function toSlugCandidate(baseSlug: string, attempt: number): string {
  if (attempt === FIRST_SLUG_ATTEMPT) return baseSlug

  const suffix = `-${attempt}`

  return `${truncateSlug(baseSlug, SLUG_MAX_LENGTH - suffix.length)}${suffix}`
}

export function toWorkspace(
  { createdAt, ...workspace }: WorkspaceRow,
  role: WorkspaceRole,
): Workspace {
  return { ...workspace, role, createdAt: createdAt.toISOString() }
}

export function getCurrentWorkspace({
  workspace,
}: WorkspaceRequest): WorkspaceContext {
  if (!workspace) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

  return workspace
}
