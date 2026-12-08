import { createFileRoute } from '@tanstack/react-router'
import { AccountShortcutsPage } from '@pages/account-shortcuts-page'

export const Route = createFileRoute('/_account/account/shortcuts')({
  component: AccountShortcutsPage,
})
