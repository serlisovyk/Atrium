import { getRouteApi } from '@tanstack/react-router'
import { useWorkspace } from '@features/workspaces'
import { requireProjectSettingsSection } from '../../utils'

const settingsRoute = getRouteApi(
  '/_shell/workspaces/$slug/projects/$key/settings/{-$section}',
)

export function useProjectSettingsSection() {
  const workspace = useWorkspace()

  const { section } = settingsRoute.useParams()

  return requireProjectSettingsSection(workspace, section)
}
