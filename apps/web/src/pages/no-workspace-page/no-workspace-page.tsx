import { useTranslation } from 'react-i18next'
import { CreateWorkspaceForm } from '@features/workspaces'
import styles from './no-workspace-page.module.css'

export function NoWorkspacePage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('workspaces.create.title')}</h1>
      <CreateWorkspaceForm />
    </div>
  )
}
