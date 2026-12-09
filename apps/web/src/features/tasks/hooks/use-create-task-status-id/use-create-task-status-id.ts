import { useCreateTaskStore } from '../../create-task-store'

export function useCreateTaskStatusId() {
  return useCreateTaskStore((state) => state.statusId)
}
