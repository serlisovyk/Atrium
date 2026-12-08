import { Form } from '@shared/forms'
import { STATUS_FORM_FIELDS } from '../../constants'
import { useUpdateStatus } from '../../hooks'
import { statusFormSchema } from '../../schemas'
import type { UpdateStatusFormProps } from '../../types'

export function UpdateStatusForm({ status, onUpdated }: UpdateStatusFormProps) {
  const { id, name, color, category } = status

  const { update } = useUpdateStatus(id)

  return (
    <Form
      schema={statusFormSchema}
      defaultValues={{ name, color, category }}
      fields={STATUS_FORM_FIELDS}
      submitLabel="statuses.update.submit"
      onSubmit={update}
      onSuccess={onUpdated}
    />
  )
}
