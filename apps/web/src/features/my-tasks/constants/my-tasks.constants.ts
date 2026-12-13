import type { SortingStrategy } from '@dnd-kit/sortable'
import { STATUS_CATEGORY, STATUS_COLOR } from '@atrium/shared'
import type { MyTaskGroupDefinition, MyTaskGroupId } from '../types'

export const MY_TASK_GROUPS: readonly MyTaskGroupDefinition[] = [
  {
    id: 'started',
    categories: [STATUS_CATEGORY.STARTED],
    labelKey: 'myTasks.groups.started',
    boardLabelKey: 'myTasks.board.columns.started',
    color: STATUS_COLOR.YELLOW,
  },
  {
    id: 'unstarted',
    categories: [STATUS_CATEGORY.UNSTARTED],
    labelKey: 'myTasks.groups.unstarted',
    boardLabelKey: 'myTasks.board.columns.unstarted',
    color: STATUS_COLOR.BLUE,
  },
  {
    id: 'backlog',
    categories: [STATUS_CATEGORY.BACKLOG],
    labelKey: 'myTasks.groups.backlog',
    boardLabelKey: 'myTasks.board.columns.backlog',
    color: STATUS_COLOR.GRAY,
  },
  {
    id: 'closed',
    categories: [STATUS_CATEGORY.DONE, STATUS_CATEGORY.CANCELED],
    labelKey: 'myTasks.groups.closed',
    boardLabelKey: 'myTasks.board.columns.closed',
    color: STATUS_COLOR.GREEN,
  },
]

export const MY_TASK_BOARD_ORDER: readonly MyTaskGroupId[] = [
  'backlog',
  'unstarted',
  'started',
  'closed',
]

export const MY_TASKS_SKELETON_ROWS = 6

export const MY_TASK_KEY_COLLATOR = new Intl.Collator('en', { numeric: true })

export const NO_SORTING_STRATEGY: SortingStrategy = () => null
