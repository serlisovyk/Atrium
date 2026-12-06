import { z } from 'zod'
import { deleteWorkspaceRequestSchema } from '@atrium/shared'
import { Form } from '@shared/forms'
import {
  DELETE_WORKSPACE_DEFAULT_VALUES,
  DELETE_WORKSPACE_FIELDS,
} from '../../constants'
import { useDeleteWorkspace, useWorkspace } from '../../hooks'

export function DeleteWorkspaceForm() {
  const { name } = useWorkspace()

  const { remove } = useDeleteWorkspace()

  const schema = deleteWorkspaceRequestSchema.extend({ name: z.literal(name) })

  return (
    <Form
      schema={schema}
      defaultValues={DELETE_WORKSPACE_DEFAULT_VALUES}
      fields={DELETE_WORKSPACE_FIELDS}
      submitLabel="workspaces.delete.submit"
      onSubmit={remove}
    />
  )
}
