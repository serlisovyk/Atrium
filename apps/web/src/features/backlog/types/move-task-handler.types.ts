import type { Task } from '@atrium/shared'

export type MoveTaskHandler = (task: Task, sprintId: string | null) => void
