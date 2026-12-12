import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import {
  findProjectSettingsSection,
  requireProjectSettingsSection,
} from '@features/projects'
import {
  getWorkspaceRole,
  loadWorkspace,
  requireWorkspaceEditor,
} from '@features/workspaces'
import { ProjectSettingsPage } from '@pages/project-settings-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/settings/{-$section}',
)({
  head: ({ matches, match, params }) => {
    const role = getWorkspaceRole(match.context.queryClient, params.slug)

    const section = role && findProjectSettingsSection(role, params.section)

    return getPageHead(
      matches,
      section && i18n.t(section.labelKey),
      i18n.t('titles.settings'),
      params.key,
    )
  },
  loader: async ({ context, params }) => {
    const workspace = await loadWorkspace(context.queryClient, params.slug)

    requireWorkspaceEditor(workspace)
    requireProjectSettingsSection(workspace, params.section)
  },
  component: ProjectSettingsPage,
})
