import type { HeaderProps } from '@app/types'
import { UserLink } from '@features/auth'
import { LanguageMenu, ThemeMenu } from '@features/preferences'
import { TimerChip } from '@features/tasks'
import { WorkspaceSwitcher } from '@features/workspaces'
import { ConnectionStatus } from '@shared/components/connection-status'
import { HeaderActions } from '../header-actions'
import { HeaderFrame } from '../header-frame'

export function Header(props: HeaderProps) {
  return (
    <HeaderFrame {...props}>
      <WorkspaceSwitcher />
      <HeaderActions>
        <TimerChip />
        <ConnectionStatus />
        <LanguageMenu />
        <ThemeMenu />
        <UserLink />
      </HeaderActions>
    </HeaderFrame>
  )
}
