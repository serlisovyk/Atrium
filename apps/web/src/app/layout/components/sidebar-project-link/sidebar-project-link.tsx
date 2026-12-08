import { Link } from '@tanstack/react-router'
import type { SidebarProjectLinkProps } from '@app/types'
import { ROUTES } from '@shared/config'
import styles from './sidebar-project-link.module.css'

export function SidebarProjectLink({ slug, project }: SidebarProjectLinkProps) {
  const { key, name } = project

  return (
    <li>
      <Link
        to={ROUTES.PROJECT}
        params={{ slug, key }}
        title={name}
        className={styles.item}
      >
        <span className={styles.key}>{key}</span>{' '}
        <span className={styles.name}>{name}</span>
      </Link>
    </li>
  )
}
