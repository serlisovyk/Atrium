import { Avatar } from '@atrium/ui'
import type { ProjectGuestRowProps } from '../../types'
import styles from './project-guest-row.module.css'

export function ProjectGuestRow({
  userId,
  name,
  email,
  children,
}: ProjectGuestRowProps) {
  return (
    <li className={styles.row}>
      <Avatar id={userId} name={name} />
      <div className={styles.identity}>
        <p className={styles.name}>{name}</p>
        <p className={styles.email}>{email}</p>
      </div>
      {children}
    </li>
  )
}
