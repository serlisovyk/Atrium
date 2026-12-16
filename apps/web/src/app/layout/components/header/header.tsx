import type { HeaderProps } from '@app/types'
import { UserLink } from '@features/auth'
import { NotificationBell } from '@features/notifications'
import { AccessibilityButton, LanguageMenu, ThemeMenu } from '@features/preferences'
import { TimerChip } from '@features/tasks'
import { WorkspaceSwitcher } from '@features/workspaces'
import { ConnectionStatus } from '@shared/components/connection-status'
import { HeaderActions } from '../header-actions'
import { HeaderFrame } from '../header-frame'
import { HelpLink } from '../help-link'
import { SearchButton } from '../search-button'

export function Header(props: HeaderProps) {
  return (
    <HeaderFrame {...props}>
      <WorkspaceSwitcher />
      <HeaderActions>
        <SearchButton />
        <TimerChip />
        <ConnectionStatus />
        <NotificationBell />
        <HelpLink />
        <LanguageMenu />
        <ThemeMenu />
        <AccessibilityButton />
        <UserLink />
      </HeaderActions>
    </HeaderFrame>
  )
}
