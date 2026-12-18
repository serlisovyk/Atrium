import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { SidebarFavouritesProps } from '@app/types'
import { SidebarProjectLink } from '../sidebar-project-link'
import styles from './sidebar-favourites.module.css'

export function SidebarFavourites({ slug, projects }: SidebarFavouritesProps) {
  const { t } = useTranslation()

  const labelId = useId()

  return (
    <li className={styles.group}>
      <span id={labelId} className={styles.label}>
        {t('shell.projects.favourites')}
      </span>
      <ul className={styles.list} aria-labelledby={labelId}>
        {projects.map((project) => (
          <SidebarProjectLink key={project.id} slug={slug} project={project} />
        ))}
      </ul>
    </li>
  )
}
