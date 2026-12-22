import { Avatar } from '@atrium/ui'
import type { TransferMemberOptionProps } from '../../types'
import styles from './transfer-member-option.module.css'

export function TransferMemberOption(props: TransferMemberOptionProps) {
  const { member, groupName, isChecked, onSelect } = props

  const { userId, name, email, avatarUrl } = member

  return (
    <li>
      <label className={styles.option}>
        <input
          type="radio"
          name={groupName}
          value={userId}
          checked={isChecked}
          onChange={() => onSelect(userId)}
        />
        <Avatar id={userId} name={name} src={avatarUrl} />
        <span className={styles.identity}>
          <span className={styles.name}>{name}</span>
          <span className={styles.email}>{email}</span>
        </span>
      </label>
    </li>
  )
}
