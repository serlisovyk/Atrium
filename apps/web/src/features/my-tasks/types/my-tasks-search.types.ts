import type { PROJECT_VIEW } from '@shared/constants'

export interface MyTasksSearch {
  view: typeof PROJECT_VIEW.BOARD | undefined
}
