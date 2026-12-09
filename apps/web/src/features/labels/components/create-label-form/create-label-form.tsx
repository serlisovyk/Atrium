import { Form } from '@shared/forms'
import { CREATE_LABEL_DEFAULT_VALUES, LABEL_FORM_FIELDS } from '../../constants'
import { useCreateLabel } from '../../hooks'
import { labelFormSchema } from '../../schemas'
import type { CreateLabelFormProps } from '../../types'

export function CreateLabelForm({ onCreated }: CreateLabelFormProps) {
  const { create } = useCreateLabel()

  return (
    <Form
      schema={labelFormSchema}
      defaultValues={CREATE_LABEL_DEFAULT_VALUES}
      fields={LABEL_FORM_FIELDS}
      submitLabel="labels.create.submit"
      onSubmit={create}
      onSuccess={onCreated}
    />
  )
}
