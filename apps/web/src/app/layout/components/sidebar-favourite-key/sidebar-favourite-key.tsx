import { Link } from '@tanstack/react-router'
import { Tooltip } from '@atrium/ui'
import type { SidebarFavouriteKeyProps } from '@app/types'
import { ROUTES } from '@shared/config'
import styles from './sidebar-favourite-key.module.css'

export function SidebarFavouriteKey({ slug, project }: SidebarFavouriteKeyProps) {
  const { key, name } = project

  return (
    <li>
      <Tooltip label={name}>
        <Link
          to={ROUTES.PROJECT}
          params={{ slug, key }}
          aria-label={`${key} ${name}`}
          className={styles.item}
        >
          {key}
        </Link>
      </Tooltip>
    </li>
  )
}
