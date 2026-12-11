import { useTranslation } from 'react-i18next'
import {
  LabelChip,
  LoadError,
  MultiSelectField,
  Skeleton,
  SkeletonList,
} from '@atrium/ui'
import { TASK_LABELS_MAX } from '@atrium/shared'
import { useTaskLabels } from '../../hooks'
import type { TaskLabelsProps } from '../../types'

export function TaskLabels(props: TaskLabelsProps) {
  const { canEdit } = props

  const { t } = useTranslation()

  const {
    labels,
    labelIds,
    error,
    isPending,
    isFailed,
    isSaving,
    refetch,
    change,
    createLabel,
  } = useTaskLabels(props)

  if (isFailed) {
    return (
      <LoadError
        message={t('labels.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isPending) {
    return (
      <SkeletonList label={t('labels.loading')} count={1}>
        <Skeleton shape="block" />
      </SkeletonList>
    )
  }

  const options = labels.map(({ id, name, color }) => ({
    value: id,
    text: name,
    content: <LabelChip name={name} color={color} />,
  }))

  return (
    <MultiSelectField
      label={t('tasks.fields.labels')}
      options={options}
      value={labelIds}
      max={TASK_LABELS_MAX}
      limitText={t('tasks.labels.limit', { max: TASK_LABELS_MAX })}
      placeholder={t(canEdit ? 'tasks.labels.add' : 'tasks.labels.none')}
      emptyText={t('tasks.labels.empty')}
      removeText={(name) => t('tasks.labels.remove', { name })}
      createText={(name) => t('tasks.labels.create', { name })}
      error={error}
      disabled={!canEdit}
      isBusy={isSaving}
      onChange={(ids) => void change(ids)}
      onCreate={createLabel}
    />
  )
}
