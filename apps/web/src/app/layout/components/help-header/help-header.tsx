import type { HeaderProps } from '@app/types'
import { AccessibilityButton, LanguageMenu, ThemeMenu } from '@features/preferences'
import { HeaderActions } from '../header-actions'
import { HeaderFrame } from '../header-frame'
import { HelpSessionLink } from '../help-session-link'

export function HelpHeader(props: HeaderProps) {
  return (
    <HeaderFrame {...props}>
      <HeaderActions>
        <LanguageMenu />
        <ThemeMenu />
        <AccessibilityButton />
        <HelpSessionLink />
      </HeaderActions>
    </HeaderFrame>
  )
}
