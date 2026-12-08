import { useOpenWorkspace } from '@features/workspaces'
import { BaseLayout } from '../base-layout'
import { Sidebar } from '../sidebar'

export function ShellLayout() {
  const workspace = useOpenWorkspace()

  return (
    <BaseLayout
      renderSidebar={
        workspace &&
        ((slot) => <Sidebar {...slot} slug={workspace.slug} role={workspace.role} />)
      }
    />
  )
}
