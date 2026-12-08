import {
  ProjectArchiveSection,
  ProjectDetailsSection,
  ProjectGuestsSection,
  ProjectSettingsHeader,
} from '@features/projects'
import { ProjectStatusesSection } from '@features/statuses'
import { WorkspaceManagerGuard } from '@features/workspaces'
import styles from './project-settings-page.module.css'

export function ProjectSettingsPage() {
  return (
    <WorkspaceManagerGuard>
      <div className={styles.page} data-content-width="narrow">
        <ProjectSettingsHeader />
        <ProjectDetailsSection />
        <ProjectStatusesSection />
        <ProjectGuestsSection />
        <ProjectArchiveSection />
      </div>
    </WorkspaceManagerGuard>
  )
}
