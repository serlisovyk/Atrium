import type { HELP_SECTION_ID } from '@shared/constants'

export type HelpSectionId = (typeof HELP_SECTION_ID)[keyof typeof HELP_SECTION_ID]
