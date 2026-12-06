import { useTranslation } from 'react-i18next'
import { WorkspaceAuditScreen } from '@features/audit'
import { WorkspaceManagerGuard } from '@features/workspaces'
import styles from './workspace-log-page.module.css'

export function WorkspaceLogPage() {
  const { t } = useTranslation()

  return (
    <WorkspaceManagerGuard>
      <div className={styles.page}>
        <h1 className={styles.title}>{t('audit.title')}</h1>
        <WorkspaceAuditScreen />
      </div>
    </WorkspaceManagerGuard>
  )
}
