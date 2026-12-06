import { updateWorkspaceRequestSchema } from '@atrium/shared'
import { Form } from '@shared/forms'
import { UPDATE_WORKSPACE_FIELDS } from '../../constants'
import { useUpdateWorkspace, useWorkspace } from '../../hooks'

export function UpdateWorkspaceForm() {
  const { name, slug } = useWorkspace()

  const { update } = useUpdateWorkspace()

  return (
    <Form
      schema={updateWorkspaceRequestSchema}
      defaultValues={{ name, slug }}
      fields={UPDATE_WORKSPACE_FIELDS}
      submitLabel="workspaces.update.submit"
      onSubmit={update}
    />
  )
}
