import { Avatar } from '@atrium/ui'
import type { ProjectGuestRowProps } from '../../types'
import styles from './project-guest-row.module.css'

export function ProjectGuestRow(props: ProjectGuestRowProps) {
  const { userId, name, email, avatarUrl, children } = props

  return (
    <li className={styles.row}>
      <Avatar id={userId} name={name} src={avatarUrl} />
      <div className={styles.identity}>
        <p className={styles.name}>{name}</p>
        <p className={styles.email}>{email}</p>
      </div>
      {children}
    </li>
  )
}
