import { createContext } from 'react'
import type { TaskItem } from '../../types'

export const TaskItemContext = createContext<TaskItem | null>(null)
