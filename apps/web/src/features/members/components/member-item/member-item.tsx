import { useTranslation } from 'react-i18next'
import { Avatar, Badge } from '@atrium/ui'
import type { MemberItemProps } from '../../types'
import styles from './member-item.module.css'

export function MemberItem(props: MemberItemProps) {
  const { member, motion, children } = props

  const { t } = useTranslation()

  const { userId, name, email, avatarUrl, role } = member

  return (
    <li className={styles.item} data-row-motion={motion}>
      <Avatar id={userId} name={name} src={avatarUrl} />
      <div className={styles.identity}>
        <p className={styles.name}>{name}</p>
        <p className={styles.email}>{email}</p>
      </div>
      <Badge>{t(`roles.${role}`)}</Badge>
      {children}
    </li>
  )
}
