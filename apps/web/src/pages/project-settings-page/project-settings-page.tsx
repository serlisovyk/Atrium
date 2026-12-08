import {
  ProjectArchiveSection,
  ProjectDetailsSection,
  ProjectSettingsHeader,
} from '@features/projects'
import { WorkspaceManagerGuard } from '@features/workspaces'
import styles from './project-settings-page.module.css'

export function ProjectSettingsPage() {
  return (
    <WorkspaceManagerGuard>
      <div className={styles.page} data-content-width="narrow">
        <ProjectSettingsHeader />
        <ProjectDetailsSection />
        <ProjectArchiveSection />
      </div>
    </WorkspaceManagerGuard>
  )
}
