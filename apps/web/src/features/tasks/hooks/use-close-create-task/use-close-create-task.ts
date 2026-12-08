import { useCreateTaskStore } from '../../create-task-store'

export function useCloseCreateTask() {
  return useCreateTaskStore((state) => state.close)
}
