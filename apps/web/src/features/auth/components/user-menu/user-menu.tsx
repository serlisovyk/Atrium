import type { PropsWithChildren } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Menu, MenuItem } from '@atrium/ui'
import { useUserMenu } from '../../hooks'
import styles from './user-menu.module.css'

export function UserMenu({ children }: PropsWithChildren) {
  const { t } = useTranslation()

  const {
    user,
    isServerAdmin,
    logout,
    openAccount,
    openAdminUsers,
    openAdminAudit,
  } = useUserMenu()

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
      {isServerAdmin && (
        <MenuItem onSelect={openAdminUsers}>{t('admin.users.menu')}</MenuItem>
      )}
      {isServerAdmin && (
        <MenuItem onSelect={openAdminAudit}>{t('admin.audit.title')}</MenuItem>
      )}
      {children}
      <MenuItem onSelect={logout}>{t('auth.logout')}</MenuItem>
    </Menu>
  )
}
