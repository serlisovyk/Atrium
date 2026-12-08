import type { Status } from '@atrium/shared'
import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useMoveStatusMutation } from '../../queries'

export function useMoveStatus(statuses: readonly Status[]) {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { moveStatus, isPending, isError } = useMoveStatusMutation(slug, key)

  const moveUp = (index: number) => {
    const status = statuses[index]

    if (!status || isPending) return

    const afterId = statuses[index - 2]?.id ?? null

    moveStatus({ statusId: status.id, request: { afterId } })
  }

  const moveDown = (index: number) => {
    const status = statuses[index]
    const next = statuses[index + 1]

    if (!status || !next || isPending) return

    moveStatus({ statusId: status.id, request: { afterId: next.id } })
  }

  return { moveUp, moveDown, isError }
}
