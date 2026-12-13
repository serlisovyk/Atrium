import { PROJECT_VIEW } from '@shared/constants'
import type { MyTasksSearch } from '../../types'

export function parseMyTasksSearch(raw: Record<string, unknown>): MyTasksSearch {
  const view = raw.view === PROJECT_VIEW.BOARD ? PROJECT_VIEW.BOARD : undefined

  return { view }
}
