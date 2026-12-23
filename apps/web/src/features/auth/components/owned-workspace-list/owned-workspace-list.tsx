import { useId } from 'react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@shared/config'
import type { OwnedWorkspaceListProps } from '../../types'
import styles from './owned-workspace-list.module.css'

export function OwnedWorkspaceList({ workspaces }: OwnedWorkspaceListProps) {
  const { t } = useTranslation()

  const captionId = useId()

  return (
    <div className={styles.content}>
      <p id={captionId}>{t('auth.deleteAccount.ownedWorkspaces')}</p>
      <ul aria-labelledby={captionId} className={styles.list}>
        {workspaces.map(({ slug, name }) => (
          <li key={slug}>
            <Link to={ROUTES.SETTINGS} params={{ slug }}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
