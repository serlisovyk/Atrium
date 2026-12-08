import { Form } from '@shared/forms'
import { UPDATE_PROJECT_FIELDS } from '../../constants'
import { useProject, useUpdateProject } from '../../hooks'
import { updateProjectFormSchema } from '../../schemas'

export function UpdateProjectForm() {
  const { name, description } = useProject()

  const { update } = useUpdateProject()

  return (
    <Form
      schema={updateProjectFormSchema}
      defaultValues={{ name, description }}
      fields={UPDATE_PROJECT_FIELDS}
      submitLabel="projects.update.submit"
      onSubmit={update}
    />
  )
}
