import { ConflictException } from '@nestjs/common'
import {
  FIELD_ERROR_CODE,
  SLUG_MAX_LENGTH,
  toSlug,
  truncateSlug,
  type Workspace,
  type WorkspaceRole,
} from '@atrium/shared'
import {
  DEFAULT_SLUG,
  FIRST_SLUG_ATTEMPT,
  MAX_SLUG_ATTEMPTS,
  SLUG_TAKEN_MESSAGE,
} from './workspaces.constants'
import type { WorkspaceUpdatedPayload, WorkspaceViewRow } from './workspaces.types'

export function toSlugBase(name: string): string {
  return toSlug(name) || DEFAULT_SLUG
}

export function toSlugCandidate(baseSlug: string, attempt: number): string {
  if (attempt === FIRST_SLUG_ATTEMPT) return baseSlug

  const suffix = `-${attempt}`

  return `${truncateSlug(baseSlug, SLUG_MAX_LENGTH - suffix.length)}${suffix}`
}

export function toSlugCandidates(baseSlug: string): string[] {
  return Array.from({ length: MAX_SLUG_ATTEMPTS }, (_item, index) =>
    toSlugCandidate(baseSlug, FIRST_SLUG_ATTEMPT + index),
  )
}

export function toWorkspace(row: WorkspaceViewRow, role: WorkspaceRole): Workspace {
  const { createdAt, ...workspace } = row

  return { ...workspace, role, createdAt: createdAt.toISOString() }
}

export function toWorkspaceUpdatedPayload(
  workspace: Workspace,
): WorkspaceUpdatedPayload {
  const { id, name, slug, iconUrl, createdAt } = workspace

  return {
    workspaceId: id,
    workspace: { id, name, slug, iconUrl, createdAt },
  }
}

export function toSlugTakenException(): ConflictException {
  return new ConflictException({
    message: SLUG_TAKEN_MESSAGE,
    details: { slug: FIELD_ERROR_CODE.SLUG_TAKEN },
  })
}
