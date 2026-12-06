import type { SidebarState } from '@app/types'
import { storedSidebarSchema } from '../../../schemas'

export function mergeStoredSidebar(
  persisted: unknown,
  current: SidebarState,
): SidebarState {
  const stored = storedSidebarSchema.safeParse(persisted)

  if (!stored.success) return current

  return { ...current, ...stored.data }
}
