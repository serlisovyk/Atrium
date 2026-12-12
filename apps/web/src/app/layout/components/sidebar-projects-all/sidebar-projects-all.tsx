import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { SidebarProjectsAllProps } from '@app/types'
import { ROUTES } from '@shared/config'
import styles from './sidebar-projects-all.module.css'

export function SidebarProjectsAll({ slug, count }: SidebarProjectsAllProps) {
  const { t } = useTranslation()

  return (
    <li>
      <Link
        to={ROUTES.PROJECTS}
        params={{ slug }}
        activeOptions={{ exact: true }}
        className={styles.link}
      >
        {t('shell.projects.showAll', { count })}
      </Link>
    </li>
  )
}
