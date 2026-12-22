import { useTranslation } from 'react-i18next'
import { TransferWorkspaceSection } from '@features/members'
import {
  DeleteWorkspaceSection,
  WorkspaceDetailsSection,
  WorkspaceIconSection,
  WorkspaceManagerGuard,
} from '@features/workspaces'
import styles from './settings-page.module.css'

export function SettingsPage() {
  const { t } = useTranslation()

  return (
    <WorkspaceManagerGuard>
      <div className={styles.page} data-content-width="narrow">
        <h1 className={styles.title}>{t('workspaces.settings.title')}</h1>
        <WorkspaceDetailsSection />
        <WorkspaceIconSection />
        <TransferWorkspaceSection />
        <DeleteWorkspaceSection />
      </div>
    </WorkspaceManagerGuard>
  )
}
