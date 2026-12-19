import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, type PointerEvent } from 'react'
import { useWorkspace } from '@features/workspaces'
import { TASK_PREFETCH_DELAY, TASK_PREFETCH_POINTERS } from '../../constants'
import { prefetchTaskDialog } from '../../utils'

export function usePrefetchTask(
  projectKey: string,
  number: number,
  isPaused: boolean,
) {
  const queryClient = useQueryClient()

  const { slug } = useWorkspace()

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const cancel = () => clearTimeout(timer.current)

  useEffect(() => cancel, [])

  const onPointerEnter = (event: PointerEvent) => {
    if (isPaused || !TASK_PREFETCH_POINTERS.includes(event.pointerType)) return

    cancel()

    timer.current = setTimeout(() => {
      void prefetchTaskDialog(queryClient, slug, projectKey, number)
    }, TASK_PREFETCH_DELAY)
  }

  return { onPointerEnter, onPointerLeave: cancel }
}
