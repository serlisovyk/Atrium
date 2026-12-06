import { createWorkspaceRequestSchema } from '@atrium/shared'
import { Form } from '@shared/forms'
import {
  CREATE_WORKSPACE_DEFAULT_VALUES,
  CREATE_WORKSPACE_FIELDS,
} from '../../constants'
import { useCreateWorkspace } from '../../hooks'
import type { CreateWorkspaceFormProps } from '../../types'

export function CreateWorkspaceForm({ onCreated }: CreateWorkspaceFormProps) {
  const { create } = useCreateWorkspace()

  return (
    <Form
      schema={createWorkspaceRequestSchema}
      defaultValues={CREATE_WORKSPACE_DEFAULT_VALUES}
      fields={CREATE_WORKSPACE_FIELDS}
      submitLabel="workspaces.create.submit"
      onSubmit={create}
      onSuccess={onCreated}
    />
  )
}
