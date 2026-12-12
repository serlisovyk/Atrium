import { useTranslation } from 'react-i18next'
import { LoadError, SelectField, Spinner } from '@atrium/ui'
import { NO_TEMPLATE_VALUE } from '../../constants'
import {
  useCreateTaskOptions,
  useCreateTaskStatusId,
  useTemplateChoice,
} from '../../hooks'
import type { CreateTaskDialogContentProps } from '../../types'
import { getInitialStatusId } from '../../utils'
import { CreateTaskForm } from '../create-task-form'
import styles from './create-task-dialog-content.module.css'

export function CreateTaskDialogContent({
  projectKey,
  hasSprints,
}: CreateTaskDialogContentProps) {
  const { t } = useTranslation()

  const {
    statuses,
    assignees,
    labels,
    sprintOptions,
    isPending,
    isFailed,
    refetch,
  } = useCreateTaskOptions(projectKey, hasSprints)

  const { templates, chosen, choiceKey, isFromTemplate, choose } =
    useTemplateChoice(projectKey)

  const presetStatusId = useCreateTaskStatusId()

  if (isFailed) {
    return (
      <LoadError
        message={t('tasks.create.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isPending) return <Spinner label={t('tasks.create.loading')} />

  const statusId = getInitialStatusId(statuses, presetStatusId)

  const templateOptions = [
    { value: NO_TEMPLATE_VALUE, label: t('tasks.options.noTemplate') },
    ...templates.map(({ id, name }) => ({ value: id, label: name })),
  ]

  return (
    <div className={styles.content}>
      {templates.length > 0 && (
        <SelectField
          label={t('tasks.fields.template')}
          options={templateOptions}
          value={chosen?.id ?? NO_TEMPLATE_VALUE}
          data-autofocus={isFromTemplate || undefined}
          onChange={(event) => choose(event.target.value)}
        />
      )}
      <CreateTaskForm
        key={choiceKey}
        projectKey={projectKey}
        template={chosen}
        statuses={statuses}
        assignees={assignees}
        labels={labels}
        sprintOptions={sprintOptions}
        statusId={statusId}
      />
    </div>
  )
}
