import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import styles from './project-settings-header.module.css'

export function ProjectSettingsHeader() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { key, name } = useProject()

  return (
    <header className={styles.header}>
      <Link to={ROUTES.PROJECT} params={{ slug, key }} className={styles.back}>
        {name}
      </Link>
      <h1 className={styles.title}>{t('projects.settings.title')}</h1>
    </header>
  )
}
