import { BaseLayout } from '../base-layout'
import { HelpHeader } from '../help-header'

export function PrivacyLayout() {
  return <BaseLayout renderHeader={(slot) => <HelpHeader {...slot} />} />
}
