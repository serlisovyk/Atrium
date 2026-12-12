import { useTranslation } from 'react-i18next'
import { TASK_SPRINT_FILTER } from '@atrium/shared'
import { LoadError } from '@atrium/ui'
import { SprintBurndown } from '@features/sprints'
import { useBoardSprintBar } from '../../hooks'
import type { BoardSprintBarProps } from '../../types'
import { BoardNoSprintHint } from '../board-no-sprint-hint'
import { BoardSprintHeader } from '../board-sprint-header'

export function BoardSprintBar({ projectKey, isArchived }: BoardSprintBarProps) {
  const { t } = useTranslation()

  const {
    scope,
    today,
    activeSprint,
    plannedSprints,
    donePoints,
    openCount,
    hasNoActiveSprint,
    canComplete,
    changeScope,
    openBacklog,
    isFailed,
    refetch,
  } = useBoardSprintBar(projectKey, isArchived)

  return (
    <>
      {isFailed && (
        <LoadError
          message={t('board.sprint.loadError')}
          retryLabel={t('common.retry')}
          onRetry={refetch}
        />
      )}
      {activeSprint && (
        <BoardSprintHeader
          projectKey={projectKey}
          sprint={activeSprint}
          plannedSprints={plannedSprints}
          scope={scope}
          today={today}
          donePoints={donePoints}
          openCount={openCount}
          canComplete={canComplete}
          onScopeChange={changeScope}
          onCompleted={openBacklog}
        />
      )}
      {activeSprint && scope === TASK_SPRINT_FILTER.ACTIVE && (
        <SprintBurndown
          projectKey={projectKey}
          sprintId={activeSprint.id}
          sprintName={activeSprint.name}
          today={today}
          title={t('sprints.burndown.title')}
          level={2}
          isRemembered
        />
      )}
      {hasNoActiveSprint && <BoardNoSprintHint projectKey={projectKey} />}
    </>
  )
}
