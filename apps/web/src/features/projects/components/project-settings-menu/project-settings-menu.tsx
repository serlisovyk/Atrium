import { useMediaQuery } from '@shared/hooks'
import { PROJECT_SETTINGS_MENU_QUERY } from '../../constants'
import { ProjectSettingsLinks } from '../project-settings-links'
import { ProjectSettingsSelect } from '../project-settings-select'

export function ProjectSettingsMenu() {
  const isWide = useMediaQuery(PROJECT_SETTINGS_MENU_QUERY)

  if (isWide) return <ProjectSettingsLinks />

  return <ProjectSettingsSelect />
}
