import {
  WORKSPACE_ROLE,
  type CreateWorkspaceRequest,
  type DeleteWorkspaceRequest,
  type UpdateWorkspaceRequest,
  type WorkspaceRole,
} from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'

export const MANAGER_ROLES: readonly WorkspaceRole[] = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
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
