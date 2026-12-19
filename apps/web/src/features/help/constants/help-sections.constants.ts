import {
  Accessibility,
  Columns3,
  FolderKanban,
  Keyboard,
  Rocket,
  SquareCheckBig,
  Star,
  Users,
} from 'lucide-react'
import { HELP_SECTION_ID } from '@shared/constants'

export const HELP_SECTIONS = [
  {
    id: HELP_SECTION_ID.START,
    icon: Rocket,
    titleKey: 'help.sections.start',
    descriptionKey: 'help.cards.start',
  },
  {
    id: HELP_SECTION_ID.WORKSPACES,
    icon: Users,
    titleKey: 'help.sections.workspaces',
    descriptionKey: 'help.cards.workspaces',
  },
  {
    id: HELP_SECTION_ID.PROJECTS,
    icon: FolderKanban,
    titleKey: 'help.sections.projects',
    descriptionKey: 'help.cards.projects',
  },
  {
    id: HELP_SECTION_ID.BOARD,
    icon: Columns3,
    titleKey: 'help.sections.board',
    descriptionKey: 'help.cards.board',
  },
  {
    id: HELP_SECTION_ID.TASKS,
    icon: SquareCheckBig,
    titleKey: 'help.sections.tasks',
    descriptionKey: 'help.cards.tasks',
  },
  {
    id: HELP_SECTION_ID.SAVED,
    icon: Star,
    titleKey: 'help.sections.saved',
    descriptionKey: 'help.cards.saved',
  },
  {
    id: HELP_SECTION_ID.SHORTCUTS,
    icon: Keyboard,
    titleKey: 'help.sections.shortcuts',
    descriptionKey: 'help.cards.shortcuts',
  },
  {
    id: HELP_SECTION_ID.ACCESSIBILITY,
    icon: Accessibility,
    titleKey: 'help.sections.accessibility',
    descriptionKey: 'help.cards.accessibility',
  },
] as const
