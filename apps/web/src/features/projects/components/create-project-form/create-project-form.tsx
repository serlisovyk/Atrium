import { Form } from '@shared/forms'
import {
  CREATE_PROJECT_DEFAULT_VALUES,
  CREATE_PROJECT_FIELDS,
} from '../../constants'
import { useCreateProject } from '../../hooks'
import { createProjectFormSchema } from '../../schemas'
import type { CreateProjectFormProps } from '../../types'

export function CreateProjectForm({ onCreated }: CreateProjectFormProps) {
  const { create } = useCreateProject()

  return (
    <Form
      schema={createProjectFormSchema}
      defaultValues={CREATE_PROJECT_DEFAULT_VALUES}
      fields={CREATE_PROJECT_FIELDS}
      submitLabel="projects.create.submit"
      onSubmit={create}
      onSuccess={onCreated}
    />
  )
}
