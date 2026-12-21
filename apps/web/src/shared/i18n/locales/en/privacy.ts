import type { LocaleShape } from '../../types'
import type { privacy as ukPrivacy } from '../uk/privacy'

export const privacy = {
  link: 'Privacy',
  title: 'Privacy',
  updatedAt: 'Last updated: {{date}}',
} as const satisfies LocaleShape<typeof ukPrivacy>
