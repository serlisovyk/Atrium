import { Form } from '@shared/forms'
import { CREATE_PROJECT_DEFAULT_VALUES } from '../../constants'
import { useCreateProject, useCreateProjectFields } from '../../hooks'
import { createProjectFormSchema } from '../../schemas'
import type { CreateProjectFormProps } from '../../types'

export function CreateProjectForm({ onCreated }: CreateProjectFormProps) {
  const { create } = useCreateProject()

  const fields = useCreateProjectFields()

  return (
    <Form
      schema={createProjectFormSchema}
      defaultValues={CREATE_PROJECT_DEFAULT_VALUES}
      fields={fields}
      submitLabel="projects.create.submit"
      onSubmit={create}
      onSuccess={onCreated}
    />
  )
}
