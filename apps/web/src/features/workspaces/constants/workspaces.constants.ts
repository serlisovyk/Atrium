import type { CreateWorkspaceRequest } from '@atrium/shared'
import type { FormFieldConfig } from '@shared/forms'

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
