import { UserCog } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Menu, MenuItemRadio } from '@atrium/ui'
import type { MemberRoleMenuProps } from '../../types'
import styles from './member-role-menu.module.css'

export function MemberRoleMenu(props: MemberRoleMenuProps) {
  const { name, currentRole, roles, onSelect } = props

  const { t } = useTranslation()

  return (
    <Menu
      label={t('members.changeRole', { name })}
      trigger={
        <UserCog
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      }
    >
      {roles.map((role) => (
        <MenuItemRadio
          key={role}
          isChecked={role === currentRole}
          onSelect={() => onSelect(role)}
        >
          {t(`roles.${role}`)}
        </MenuItemRadio>
      ))}
    </Menu>
  )
}
