import { findHelpSection, HelpSection } from '@features/help'
import { ShortcutsList } from '@features/shortcuts'
import { HELP_SECTION_ID } from '@shared/constants'
import { NotFoundPage } from '../not-found-page'
import type { HelpSectionPageProps } from '../types'

export function HelpSectionPage({ id }: HelpSectionPageProps) {
  const section = findHelpSection(id)

  if (!section) return <NotFoundPage />

  return (
    <HelpSection section={section}>
      {section.id === HELP_SECTION_ID.SHORTCUTS && <ShortcutsList />}
    </HelpSection>
  )
}
