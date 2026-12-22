import { NotFoundException } from '@nestjs/common'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'
import {
  MEMBERSHIP_KEY_SEPARATOR,
  WORKSPACE_EDITOR_ROLES,
  WORKSPACE_NOT_FOUND_MESSAGE,
} from './workspace-access.constants'
import type {
  ProjectViewRequest,
  ViewingMembership,
  WorkspaceContext,
  WorkspaceRequest,
} from './workspace-access.types'

export function getCurrentWorkspace({
  workspace,
}: WorkspaceRequest): WorkspaceContext {
  if (!workspace) throw new NotFoundException(WORKSPACE_NOT_FOUND_MESSAGE)

  return workspace
}

export function isWorkspaceEditor(role: WorkspaceRole): boolean {
  const roles: readonly WorkspaceRole[] = WORKSPACE_EDITOR_ROLES

  return roles.includes(role)
}

export function toMembershipKey(userId: string, workspaceId: string): string {
  return [userId, workspaceId].join(MEMBERSHIP_KEY_SEPARATOR)
}

export function toMembershipsByKey(
  memberships: readonly ViewingMembership[],
): Map<string, ViewingMembership> {
  const byKey = new Map<string, ViewingMembership>()

  for (const membership of memberships) {
    const { userId, workspaceId } = membership

    byKey.set(toMembershipKey(userId, workspaceId), membership)
  }

  return byKey
}

export function canViewProject(
  request: ProjectViewRequest,
  memberships: ReadonlyMap<string, ViewingMembership>,
): boolean {
  const { userId, workspaceId, projectId } = request

  const membership = memberships.get(toMembershipKey(userId, workspaceId))

  if (!membership) return false

  if (membership.role !== WORKSPACE_ROLE.GUEST) return true

  return membership.projects.some((guest) => guest.projectId === projectId)
}
