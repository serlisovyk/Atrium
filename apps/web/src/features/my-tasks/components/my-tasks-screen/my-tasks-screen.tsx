import { useTranslation } from 'react-i18next'
import { LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { MY_TASKS_SKELETON_ROWS } from '../../constants'
import { useMyTasks } from '../../hooks'
import { MyTaskGroupSection } from '../my-task-group-section'
import { MyTasksEmpty } from '../my-tasks-empty'
import styles from './my-tasks-screen.module.css'

export function MyTasksScreen() {
  const { t } = useTranslation()

  const { groups, isPending, isFailed, isEmpty, refetch } = useMyTasks()

  return (
    <div className={styles.screen}>
      <h1 className={styles.title}>{t('myTasks.title')}</h1>
      {isPending && (
        <SkeletonList label={t('tasks.loading')} count={MY_TASKS_SKELETON_ROWS}>
          <Skeleton shape="block" />
        </SkeletonList>
      )}
      {isFailed && (
        <LoadError
          message={t('tasks.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && <MyTasksEmpty />}
      {groups.map((group) => (
        <MyTaskGroupSection key={group.id} group={group} />
      ))}
    </div>
  )
}
