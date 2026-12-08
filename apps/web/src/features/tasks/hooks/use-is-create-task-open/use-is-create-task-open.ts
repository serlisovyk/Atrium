import { useCreateTaskStore } from '../../create-task-store'

export function useIsCreateTaskOpen() {
  return useCreateTaskStore((state) => state.isOpen)
}
