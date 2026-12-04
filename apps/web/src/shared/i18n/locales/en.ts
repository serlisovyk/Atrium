import type { LocaleShape } from '@shared/i18n/types'
import type { uk } from './uk'

export const en = {
  shell: {
    nav: {
      overview: 'Overview',
      tasks: 'Tasks',
      planner: 'Planner',
      documents: 'Documents',
      chat: 'Chat',
    },
    soon: 'soon',
    menu: 'Menu',
  },
  preferences: {
    theme: {
      label: 'Theme',
      system: 'System',
      light: 'Light',
      dark: 'Dark',
    },
    language: {
      label: 'Language',
      uk: 'Українська',
      en: 'English',
    },
  },
  notFound: {
    title: 'Page not found',
    home: 'Go home',
  },
  overview: {
    title: 'Overview',
    empty: 'Your workspace will appear here',
  },
} as const satisfies LocaleShape<typeof uk>
