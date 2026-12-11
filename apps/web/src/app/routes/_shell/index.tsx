import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { redirectToWorkspace } from '@features/workspaces'
import { NoWorkspacePage } from '@pages/no-workspace-page'

export const Route = createFileRoute('/_shell/')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.createWorkspace')),
  beforeLoad: ({ context }) => redirectToWorkspace(context.queryClient),
  component: NoWorkspacePage,
})
