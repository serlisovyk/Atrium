import { ListChecks } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState, ICON_STROKE_WIDTH, LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS } from '@shared/constants'
import { useProjectTasks } from '../../hooks'
import type { TaskListProps } from '../../types'
import { TaskGroup } from '../task-group'
import { TaskRowSkeleton } from '../task-row-skeleton'
import styles from './task-list.module.css'

export function TaskList({ projectKey }: TaskListProps) {
  const { t } = useTranslation()

  const { groups, isEmpty, isPending, isFailed, refetch } =
    useProjectTasks(projectKey)

  if (isPending) {
    return (
      <SkeletonList label={t('tasks.loading')} count={SKELETON_LIST_ROWS}>
        <TaskRowSkeleton />
      </SkeletonList>
    )
  }

  if (isFailed) {
    return (
      <LoadError
        message={t('tasks.loadError')}
        retryLabel={t('common.retry')}
        onRetry={refetch}
      />
    )
  }

  if (isEmpty) {
    return (
      <EmptyState
        icon={<ListChecks strokeWidth={ICON_STROKE_WIDTH} />}
        title={t('tasks.empty.title')}
      />
    )
  }

  return (
    <div className={styles.groups}>
      {groups.map((group) => (
        <TaskGroup key={group.status.id} group={group} projectKey={projectKey} />
      ))}
    </div>
  )
}
