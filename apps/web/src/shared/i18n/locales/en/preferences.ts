import type { LocaleShape } from '../../types'
import type { preferences as ukPreferences } from '../uk/preferences'

export const preferences = {
  menu: {
    label: 'Language and appearance',
  },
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
  section: {
    title: 'Language and theme',
    hint: 'Your choice is kept on the account and applies on every device.',
  },
  accessibility: {
    label: 'Accessibility',
    info: 'Information',
    reset: 'Reset',
    textSize: {
      label: 'Text size',
      standard: 'Standard',
      large: 'Large',
      xlarge: 'Extra large',
    },
    highContrast: {
      label: 'High contrast',
      hint: 'Darker text and clearer borders.',
    },
    underlineLinks: {
      label: 'Underline links',
      hint: 'Every link in the text is underlined.',
    },
    reduceMotion: {
      label: 'Less motion',
      hint: 'Turns off the in-app animations. The system setting is always honoured.',
    },
  },
} as const satisfies LocaleShape<typeof ukPreferences>
