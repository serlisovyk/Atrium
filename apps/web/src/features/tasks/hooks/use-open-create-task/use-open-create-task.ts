import { useCreateTaskStore } from '../../create-task-store'

export function useOpenCreateTask() {
  return useCreateTaskStore((state) => state.open)
}
