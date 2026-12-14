import { BaseLayout } from '../base-layout'
import { HelpHeader } from '../help-header'
import { HelpSidebar } from '../help-sidebar'

export function HelpLayout() {
  return (
    <BaseLayout
      renderHeader={(slot) => <HelpHeader {...slot} />}
      renderSidebar={(slot) => <HelpSidebar {...slot} />}
    />
  )
}
