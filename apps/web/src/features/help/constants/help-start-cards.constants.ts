import { HELP_SECTION_ID } from '@shared/constants'

export const HELP_START_CARDS = [
  { questionKey: 'help.startCards.project', section: HELP_SECTION_ID.PROJECTS },
  { questionKey: 'help.startCards.invite', section: HELP_SECTION_ID.START },
  { questionKey: 'help.startCards.guest', section: HELP_SECTION_ID.WORKSPACES },
  { questionKey: 'help.startCards.keyboard', section: HELP_SECTION_ID.BOARD },
] as const
