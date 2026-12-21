import type { LocaleShape } from '../../types'
import type { overview as ukOverview } from '../uk/overview'

export const overview = {
  title: 'Overview',
} as const satisfies LocaleShape<typeof ukOverview>
