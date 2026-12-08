import { useTranslation } from 'react-i18next'
import { Form } from '@shared/forms'
import { useDeleteStatus } from '../../hooks'
import { deleteStatusFormSchema } from '../../schemas'
import type { DeleteStatusFormProps } from '../../types'
import { buildDeleteStatusFields } from '../../utils'
import styles from './delete-status-form.module.css'

export function DeleteStatusForm(props: DeleteStatusFormProps) {
  const { status, targets, taskCount, onDeleted } = props

  const { t } = useTranslation()

  const hasTasks = taskCount > 0

  const { remove } = useDeleteStatus(status.id, hasTasks)

  const fields = hasTasks ? buildDeleteStatusFields(targets) : []
  const description = hasTasks
    ? t('statuses.delete.withTasks', { count: taskCount })
    : t('statuses.delete.withoutTasks', { name: status.name })

  return (
    <div className={styles.content}>
      <p>{description}</p>
      <Form
        schema={deleteStatusFormSchema}
        defaultValues={{ moveTo: targets[0]?.id ?? '' }}
        fields={fields}
        submitLabel="statuses.delete.submit"
        onSubmit={remove}
        onSuccess={onDeleted}
      />
    </div>
  )
}
