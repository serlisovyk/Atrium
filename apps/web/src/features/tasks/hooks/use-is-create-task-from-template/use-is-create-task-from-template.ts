import { useCreateTaskStore } from '../../create-task-store'

export function useIsCreateTaskFromTemplate() {
  return useCreateTaskStore((state) => state.isFromTemplate)
}
