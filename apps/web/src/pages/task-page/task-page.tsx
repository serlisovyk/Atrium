import { useProject } from '@features/projects'
import { TaskDialog } from '@features/tasks'

export function TaskPage() {
  const { archivedAt, sprintsEnabled } = useProject()

  return <TaskDialog isArchived={archivedAt !== null} hasSprints={sprintsEnabled} />
}
