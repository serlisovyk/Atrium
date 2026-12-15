import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { ProjectTrashPage } from '@pages/project-trash-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/projects/$key/trash')(
  {
    head: ({ matches, params }) => {
      return getPageHead(matches, i18n.t('titles.trash'), params.key)
    },
    component: ProjectTrashPage,
  },
)
