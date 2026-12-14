import { useEffect, useRef, useState } from 'react'
import { DRAFT_SAVE_DELAY_MS } from '../../constants'
import type { PendingWrite } from '../../types'
import { readDraft, removeDraft, writeDraft } from '../../utils'

export function useDraft(key: string) {
  const [restored] = useState(() => readDraft(key))

  const pendingRef = useRef<PendingWrite | null>(null)

  const flush = () => {
    const pending = pendingRef.current

    if (!pending) return

    clearTimeout(pending.timer)
    pendingRef.current = null
    writeDraft(key, pending.text)
  }

  const save = (text: string) => {
    if (pendingRef.current) clearTimeout(pendingRef.current.timer)

    pendingRef.current = {
      text,
      timer: setTimeout(flush, DRAFT_SAVE_DELAY_MS),
    }
  }

  const discard = () => {
    if (pendingRef.current) clearTimeout(pendingRef.current.timer)

    pendingRef.current = null
    removeDraft(key)
  }

  const flushRef = useRef(flush)

  useEffect(() => {
    flushRef.current = flush
  })

  useEffect(() => () => flushRef.current(), [])

  return { restored, save, discard }
}
