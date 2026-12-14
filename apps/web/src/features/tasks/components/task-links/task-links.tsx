import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { TASK_LINKS_SKELETON_ROWS } from '../../constants'
import { useTaskLinks } from '../../hooks'
import type { TaskLinksProps } from '../../types'
import { AddTaskLinkForm } from '../add-task-link-form'
import { TaskLinkList } from '../task-link-list'
import styles from './task-links.module.css'

export function TaskLinks(props: TaskLinksProps) {
  const { task, projectKey } = props

  const { t } = useTranslation()

  const headingId = useId()

  const { groups, canLink, isPending, isFailed, isRemoveFailed, retry, removeLink } =
    useTaskLinks(props)

  const isEmpty = !isPending && !isFailed && groups.length === 0

  return (
    <section aria-labelledby={headingId} className={styles.links}>
      <h3 id={headingId} className={styles.title}>
        {t('tasks.links.title')}
      </h3>
      {isFailed && (
        <LoadError
          message={t('tasks.links.loadError')}
          retryLabel={t('common.retry')}
          onRetry={retry}
        />
      )}
      {isPending && (
        <SkeletonList
          label={t('tasks.links.loading')}
          count={TASK_LINKS_SKELETON_ROWS}
        >
          <Skeleton shape="block" />
        </SkeletonList>
      )}
      {isEmpty && <p className={styles.empty}>{t('tasks.links.empty')}</p>}
      {groups.map(({ group, items }) => (
        <TaskLinkList
          key={group}
          group={group}
          items={items}
          canRemove={canLink}
          onRemove={removeLink}
        />
      ))}
      {isRemoveFailed && (
        <p role="alert" className={styles.error}>
          {t('tasks.links.removeError')}
        </p>
      )}
      {canLink && <AddTaskLinkForm task={task} projectKey={projectKey} />}
    </section>
  )
}
