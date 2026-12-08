import { AccountSidebar } from '../account-sidebar'
import { BaseLayout } from '../base-layout'

export function AccountLayout() {
  return <BaseLayout renderSidebar={(slot) => <AccountSidebar {...slot} />} />
}
