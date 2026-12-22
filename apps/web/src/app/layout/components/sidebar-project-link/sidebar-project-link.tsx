import { Link } from '@tanstack/react-router'
import type { SidebarProjectLinkProps } from '@app/types'
import { PictureIcon } from '@shared/components/picture-icon'
import { ROUTES } from '@shared/config'
import { SaveButton, useSetProjectSaved } from '@features/saved'
import styles from './sidebar-project-link.module.css'

export function SidebarProjectLink({ slug, project }: SidebarProjectLinkProps) {
  const { id, key, name, iconUrl, isSaved } = project

  const { setSaved } = useSetProjectSaved(slug, key)

  return (
    <li className={styles.row}>
      <Link
        to={ROUTES.PROJECT}
        params={{ slug, key }}
        title={name}
        className={styles.item}
      >
        {iconUrl && (
          <span className={styles.icon}>
            <PictureIcon id={id} name={name} src={iconUrl} />
          </span>
        )}
        <span className={styles.key}>{key}</span>{' '}
        <span className={styles.name}>{name}</span>
      </Link>
      <SaveButton
        isSaved={isSaved}
        name={name}
        className={styles.star}
        onToggle={() => setSaved(id, !isSaved)}
      />
    </li>
  )
}
