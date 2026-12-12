import { useTranslation } from 'react-i18next'
import { Card, LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useProjectTaskTemplates } from '../../hooks'
import { CreateTaskTemplateControl } from '../create-task-template-control'
import { TaskTemplateList } from '../task-template-list'
import { TaskTemplateRowSkeleton } from '../task-template-row-skeleton'

export function ProjectTaskTemplatesSection() {
  const { t } = useTranslation()

  const { templates, labels, isArchived, isPending, isFailed, refetch } =
    useProjectTaskTemplates()

  const isEmpty = !isPending && !isFailed && templates.length === 0

  return (
    <Card title={t('taskTemplates.title')}>
      {isArchived && <p>{t('taskTemplates.archived')}</p>}
      {!isArchived && <CreateTaskTemplateControl />}
      {isPending && (
        <SkeletonList label={t('taskTemplates.loading')} count={SKELETON_LIST_ROWS}>
          <TaskTemplateRowSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('taskTemplates.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && <p>{t('taskTemplates.empty')}</p>}
      {!isPending && !isFailed && !isEmpty && (
        <TaskTemplateList
          templates={templates}
          labels={labels}
          isReadOnly={isArchived}
        />
      )}
    </Card>
  )
}
