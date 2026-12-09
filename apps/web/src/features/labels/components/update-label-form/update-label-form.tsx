import { Form } from '@shared/forms'
import { LABEL_FORM_FIELDS } from '../../constants'
import { useUpdateLabel } from '../../hooks'
import { labelFormSchema } from '../../schemas'
import type { UpdateLabelFormProps } from '../../types'

export function UpdateLabelForm({ label, onUpdated }: UpdateLabelFormProps) {
  const { id, name, color } = label

  const { update } = useUpdateLabel(id)

  return (
    <Form
      schema={labelFormSchema}
      defaultValues={{ name, color }}
      fields={LABEL_FORM_FIELDS}
      submitLabel="labels.update.submit"
      onSubmit={update}
      onSuccess={onUpdated}
    />
  )
}
