import { Form } from '@shared/forms'
import { getLocalDate } from '@shared/utils/get-local-date'
import { TIME_ENTRY_FIELDS } from '../../constants'
import { useCreateTimeEntry } from '../../hooks'
import { timeEntryFormSchema } from '../../schemas'
import type { TimeEntryFormProps } from '../../types'

export function TimeEntryForm(props: TimeEntryFormProps) {
  const { create } = useCreateTimeEntry(props)

  return (
    <Form
      schema={timeEntryFormSchema}
      defaultValues={{ duration: '', date: getLocalDate(new Date()), note: '' }}
      fields={TIME_ENTRY_FIELDS}
      submitLabel="tasks.time.submit"
      onSubmit={create}
      isResetOnSuccess
    />
  )
}
