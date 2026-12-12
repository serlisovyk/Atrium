import { useCreateTaskStore } from '../../create-task-store'

export function useCreateTaskOpenCount() {
  return useCreateTaskStore((state) => state.openCount)
}
