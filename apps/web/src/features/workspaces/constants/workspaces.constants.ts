import {
  projectDeletedEventSchema,
  projectEventSchema,
  SOCKET_EVENT,
  WORKSPACE_ROLE,
  workspaceEventSchema,
  type CreateWorkspaceRequest,
  type DeleteWorkspaceRequest,
  type ProjectDeletedEvent,
  type ProjectEvent,
  type UpdateWorkspaceRequest,
  type WorkspaceEvent,
  type WorkspaceRole,
} from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'
import type { SocketSubscription } from '@shared/realtime'

export const PROJECT_CHANGED_SUBSCRIPTIONS: readonly SocketSubscription<ProjectEvent>[] =
  [
    { name: SOCKET_EVENT.PROJECT_CREATED, schema: projectEventSchema },
    { name: SOCKET_EVENT.PROJECT_UPDATED, schema: projectEventSchema },
    { name: SOCKET_EVENT.PROJECT_ARCHIVED, schema: projectEventSchema },
    { name: SOCKET_EVENT.PROJECT_RESTORED, schema: projectEventSchema },
  ]

export const PROJECT_DELETED_SUBSCRIPTIONS: readonly SocketSubscription<ProjectDeletedEvent>[] =
  [{ name: SOCKET_EVENT.PROJECT_DELETED, schema: projectDeletedEventSchema }]

export const WORKSPACE_UPDATED_SUBSCRIPTIONS: readonly SocketSubscription<WorkspaceEvent>[] =
  [{ name: SOCKET_EVENT.WORKSPACE_UPDATED, schema: workspaceEventSchema }]

export const MANAGER_ROLES: readonly WorkspaceRole[] = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
]

export const EDITOR_ROLES: readonly WorkspaceRole[] = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
  WORKSPACE_ROLE.MEMBER,
]

export const CREATE_WORKSPACE_FIELDS: readonly FormFieldConfig<CreateWorkspaceRequest>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'workspaces.fields.name',
      autoComplete: 'off',
    },
  ]

export const CREATE_WORKSPACE_DEFAULT_VALUES = { name: '' }

export const UPDATE_WORKSPACE_FIELDS: readonly FormFieldConfig<UpdateWorkspaceRequest>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'workspaces.fields.name',
      autoComplete: 'off',
    },
    {
      name: 'slug',
      type: 'text',
      label: 'workspaces.fields.slug',
      autoComplete: 'off',
    },
  ]

export const DELETE_WORKSPACE_FIELDS: readonly FormFieldConfig<DeleteWorkspaceRequest>[] =
  [
    {
      name: 'name',
      type: 'text',
      label: 'workspaces.fields.confirmName',
      autoComplete: 'off',
    },
  ]

export const DELETE_WORKSPACE_DEFAULT_VALUES = { name: '' }
