import { createFileRoute } from '@tanstack/react-router'
import { MembersPage } from '@pages/members-page'

export const Route = createFileRoute('/_shell/w/$slug/members')({
  component: MembersPage,
})
