import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { CreateSprintControl, VelocityChart } from '@features/sprints'
import { BACKLOG_GROUP_KEY, BACKLOG_SKELETON_BLOCKS } from '../../constants'
import { useBacklog } from '../../hooks'
import type { BacklogProps } from '../../types'
import { BacklogBlock } from '../backlog-block'
import { BacklogBlockSkeleton } from '../backlog-block-skeleton'
import styles from './backlog.module.css'

export function Backlog({ projectKey, isArchived }: BacklogProps) {
  const { t } = useTranslation()

  const {
    groups,
    statuses,
    canMove,
    canManageSprints,
    today,
    moveTask,
    movedTaskId,
    isPending,
    isFailed,
    refetch,
  } = useBacklog(projectKey, isArchived)

  const isReady = !isPending && !isFailed

  return (
    <section aria-label={t('backlog.label')} className={styles.backlog}>
      {canManageSprints && (
        <div className={styles.toolbar}>
          <CreateSprintControl projectKey={projectKey} />
        </div>
      )}
      {isPending && (
        <SkeletonList label={t('tasks.loading')} count={BACKLOG_SKELETON_BLOCKS}>
          <BacklogBlockSkeleton />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('backlog.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isReady &&
        groups.map((group) => (
          <BacklogBlock
            key={group.sprint?.id ?? BACKLOG_GROUP_KEY}
            group={group}
            groups={groups}
            statuses={statuses}
            projectKey={projectKey}
            canMove={canMove}
            canManageSprints={canManageSprints}
            today={today}
            movedTaskId={movedTaskId}
            onMove={moveTask}
          />
        ))}
      {isReady && <VelocityChart projectKey={projectKey} />}
    </section>
  )
}
