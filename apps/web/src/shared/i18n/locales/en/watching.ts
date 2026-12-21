import type { LocaleShape } from '../../types'
import type { watching as ukWatching } from '../uk/watching'

export const watching = {
  watch: 'Watch',
  unwatch: 'Unwatch',
  named_one: '{{action}}, {{count}} watcher',
  named_few: '{{action}}, {{count}} watchers',
  named_many: '{{action}}, {{count}} watchers',
  named_other: '{{action}}, {{count}} watchers',
  watchError: 'Could not start watching',
  unwatchError: 'Could not stop watching',
} as const satisfies LocaleShape<typeof ukWatching>
