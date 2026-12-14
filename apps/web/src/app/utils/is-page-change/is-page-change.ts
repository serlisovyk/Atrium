import type { LocationChange } from '@app/types'

export function isPageChange(change: LocationChange) {
  return change.fromLocation !== undefined && change.pathChanged
}
