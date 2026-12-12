import { useCreateTaskStore } from '../../create-task-store'

export function useOpenCreateTaskFromTemplate() {
  return useCreateTaskStore((state) => state.openFromTemplate)
}
