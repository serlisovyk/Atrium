import { useWorkspace } from '@features/workspaces'
import { getProjectSettingsSections } from '../../utils'
import { useProject } from '../use-project'
import { useProjectSettingsSection } from '../use-project-settings-section'

export function useProjectSettingsMenu() {
  const { slug, role } = useWorkspace()

  const { key } = useProject()

  const { id: currentId } = useProjectSettingsSection()

  const sections = getProjectSettingsSections(role)

  return { slug, key, sections, currentId }
}
