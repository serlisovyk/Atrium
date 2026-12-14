import { useEffect, useRef } from 'react'

export function useCommitOnUnmount(commit: () => void) {
  const commitRef = useRef(commit)
  const isMountedRef = useRef(false)

  useEffect(() => {
    commitRef.current = commit
  })

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false

      queueMicrotask(() => {
        if (!isMountedRef.current) commitRef.current()
      })
    }
  }, [])
}
