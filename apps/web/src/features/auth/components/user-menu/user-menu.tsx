import { useTranslation } from 'react-i18next'
import { Avatar, Menu, MenuItem } from '@atrium/ui'
import { useUserMenu } from '../../hooks'
import styles from './user-menu.module.css'

export function UserMenu() {
  const { t } = useTranslation()

  const { user, logout, openAccount } = useUserMenu()

  if (!user) return null

  const { id, name } = user

  return (
    <Menu
      label={name}
      trigger={
        <>
          <Avatar id={id} name={name} />
          <span className={styles.name}>{name}</span>
        </>
      }
    >
      <MenuItem onSelect={openAccount}>{t('account.title')}</MenuItem>
      <MenuItem onSelect={logout}>{t('auth.logout')}</MenuItem>
    </Menu>
  )
}
