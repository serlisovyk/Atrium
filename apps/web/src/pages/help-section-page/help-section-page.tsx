import { findHelpSection, HelpSection } from '@features/help'
import { NotFoundPage } from '../not-found-page'
import type { HelpSectionPageProps } from '../types'

export function HelpSectionPage({ id }: HelpSectionPageProps) {
  const section = findHelpSection(id)

  if (!section) return <NotFoundPage />

  return <HelpSection section={section} />
}
