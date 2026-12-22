import { Link } from '@tanstack/react-router'
import { Tooltip } from '@atrium/ui'
import type { SidebarFavouriteKeyProps } from '@app/types'
import { PictureIcon } from '@shared/components/picture-icon'
import { ROUTES } from '@shared/config'
import styles from './sidebar-favourite-key.module.css'

export function SidebarFavouriteKey({ slug, project }: SidebarFavouriteKeyProps) {
  const { id, key, name, iconUrl } = project

  return (
    <li>
      <Tooltip label={iconUrl ? `${key} ${name}` : name}>
        <Link
          to={ROUTES.PROJECT}
          params={{ slug, key }}
          aria-label={`${key} ${name}`}
          className={styles.item}
        >
          {iconUrl ? <PictureIcon id={id} name={name} src={iconUrl} /> : key}
        </Link>
      </Tooltip>
    </li>
  )
}
