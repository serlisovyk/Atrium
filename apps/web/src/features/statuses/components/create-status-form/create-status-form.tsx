import { Form } from '@shared/forms'
import { CREATE_STATUS_DEFAULT_VALUES, STATUS_FORM_FIELDS } from '../../constants'
import { useCreateStatus } from '../../hooks'
import { statusFormSchema } from '../../schemas'
import type { CreateStatusFormProps } from '../../types'

export function CreateStatusForm({ onCreated }: CreateStatusFormProps) {
  const { create } = useCreateStatus()

  return (
    <Form
      schema={statusFormSchema}
      defaultValues={CREATE_STATUS_DEFAULT_VALUES}
      fields={STATUS_FORM_FIELDS}
      submitLabel="statuses.create.submit"
      onSubmit={create}
      onSuccess={onCreated}
    />
  )
}
