import { z } from 'zod'
import { deleteProjectRequestSchema } from '@atrium/shared'
import { Form } from '@shared/forms'
import {
  DELETE_PROJECT_DEFAULT_VALUES,
  DELETE_PROJECT_FIELDS,
} from '../../constants'
import { useDeleteProject, useProject } from '../../hooks'

export function DeleteProjectForm() {
  const { key } = useProject()

  const { remove } = useDeleteProject()

  const schema = deleteProjectRequestSchema.extend({ key: z.literal(key) })

  return (
    <Form
      schema={schema}
      defaultValues={DELETE_PROJECT_DEFAULT_VALUES}
      fields={DELETE_PROJECT_FIELDS}
      submitLabel="projects.delete.submit"
      onSubmit={remove}
    />
  )
}
