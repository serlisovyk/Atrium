import { HELP_SECTIONS } from '../../constants'

export function findHelpSection(id: string) {
  return HELP_SECTIONS.find((section) => section.id === id)
}
