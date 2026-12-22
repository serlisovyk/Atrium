import { Building2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Menu, MenuItem, MenuItemRadio } from '@atrium/ui'
import { CreateWorkspaceDialog } from '../create-workspace-dialog'
import { useWorkspaceSwitcher } from '../../hooks'
import styles from './workspace-switcher.module.css'

export function WorkspaceSwitcher() {
  const { t } = useTranslation()

  const {
    workspaces,
    currentWorkspace,
    isCreateOpen,
    openWorkspace,
    openCreate,
    closeCreate,
  } = useWorkspaceSwitcher()

  const label = currentWorkspace
    ? t('workspaces.switcher.current', { name: currentWorkspace.name })
    : t('workspaces.switcher.label')

  return (
    <>
      <Menu
        label={label}
        trigger={
          <>
            <Building2
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            {currentWorkspace && (
              <span className={styles.name}>{currentWorkspace.name}</span>
            )}
          </>
        }
      >
        {workspaces.map(({ id, name, slug }) => (
          <MenuItemRadio
            key={id}
            isChecked={slug === currentWorkspace?.slug}
            onSelect={() => openWorkspace(slug)}
          >
            {name}
          </MenuItemRadio>
        ))}
        <MenuItem onSelect={openCreate}>{t('workspaces.switcher.create')}</MenuItem>
      </Menu>
      <CreateWorkspaceDialog isOpen={isCreateOpen} onClose={closeCreate} />
    </>
  )
}
