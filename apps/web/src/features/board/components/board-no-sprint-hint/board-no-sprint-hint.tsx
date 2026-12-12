import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@shared/config'
import { PROJECT_VIEW } from '@shared/constants'
import { useWorkspace } from '@features/workspaces'
import type { BoardNoSprintHintProps } from '../../types'
import styles from './board-no-sprint-hint.module.css'

export function BoardNoSprintHint({ projectKey }: BoardNoSprintHintProps) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  return (
    <p className={styles.hint}>
      <span>{t('board.sprint.none')}</span>
      <Link
        to={ROUTES.PROJECT}
        params={{ slug, key: projectKey }}
        search={{ view: PROJECT_VIEW.BACKLOG }}
      >
        {t('board.sprint.toBacklog')}
      </Link>
    </p>
  )
}
