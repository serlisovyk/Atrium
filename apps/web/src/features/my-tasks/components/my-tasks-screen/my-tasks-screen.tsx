import { useTranslation } from 'react-i18next'
import { LoadError, Skeleton, SkeletonList } from '@atrium/ui'
import { PROJECT_VIEW } from '@shared/constants'
import { BoardSkeleton } from '@features/board'
import { MY_TASKS_SKELETON_ROWS } from '../../constants'
import { useMyTasks, useMyTasksView } from '../../hooks'
import { MyTaskGroupSection } from '../my-task-group-section'
import { MyTasksBoard } from '../my-tasks-board'
import { MyTasksEmpty } from '../my-tasks-empty'
import { MyTasksViewSwitch } from '../my-tasks-view-switch'
import styles from './my-tasks-screen.module.css'

export function MyTasksScreen() {
  const { t } = useTranslation()

  const { view } = useMyTasksView()

  const { groups, myTasks, now, isPending, isFailed, isEmpty, refetch } =
    useMyTasks()

  const isBoard = view === PROJECT_VIEW.BOARD

  return (
    <div
      className={styles.screen}
      data-content-width={isBoard ? 'wide' : undefined}
      data-fill={isBoard}
    >
      <header className={styles.header}>
        <h1 className={styles.title}>{t('myTasks.title')}</h1>
        <MyTasksViewSwitch />
      </header>
      {isPending && !isBoard && (
        <SkeletonList label={t('tasks.loading')} count={MY_TASKS_SKELETON_ROWS}>
          <Skeleton shape="block" />
        </SkeletonList>
      )}
      {isPending && isBoard && <BoardSkeleton />}
      {isFailed && (
        <LoadError
          message={t('tasks.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {isEmpty && <MyTasksEmpty />}
      {!isBoard &&
        groups.map((group) => <MyTaskGroupSection key={group.id} group={group} />)}
      {isBoard && myTasks && !isEmpty && (
        <MyTasksBoard myTasks={myTasks} now={now} />
      )}
    </div>
  )
}
