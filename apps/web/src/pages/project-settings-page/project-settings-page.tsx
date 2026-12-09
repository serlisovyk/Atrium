import { ProjectLabelsSection } from '@features/labels'
import {
  ProjectArchiveSection,
  ProjectDetailsSection,
  ProjectGuestsSection,
  ProjectSettingsHeader,
} from '@features/projects'
import { ProjectStatusesSection } from '@features/statuses'
import { WorkspaceEditorGuard, WorkspaceManagerOnly } from '@features/workspaces'
import styles from './project-settings-page.module.css'

export function ProjectSettingsPage() {
  return (
    <WorkspaceEditorGuard>
      <div className={styles.page} data-content-width="narrow">
        <ProjectSettingsHeader />
        <WorkspaceManagerOnly>
          <ProjectDetailsSection />
          <ProjectStatusesSection />
        </WorkspaceManagerOnly>
        <ProjectLabelsSection />
        <WorkspaceManagerOnly>
          <ProjectGuestsSection />
          <ProjectArchiveSection />
        </WorkspaceManagerOnly>
      </div>
    </WorkspaceEditorGuard>
  )
}
