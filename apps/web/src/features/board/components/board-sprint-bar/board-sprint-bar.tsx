import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { useBoardSprintBar } from '../../hooks'
import type { BoardSprintBarProps } from '../../types'
import { BoardNoSprintHint } from '../board-no-sprint-hint'
import { BoardSprintHeader } from '../board-sprint-header'

export function BoardSprintBar({ projectKey, isArchived }: BoardSprintBarProps) {
  const { t } = useTranslation()

  const {
    scope,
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
          donePoints={donePoints}
          openCount={openCount}
          canComplete={canComplete}
          onScopeChange={changeScope}
          onCompleted={openBacklog}
        />
      )}
      {hasNoActiveSprint && <BoardNoSprintHint projectKey={projectKey} />}
    </>
  )
}
