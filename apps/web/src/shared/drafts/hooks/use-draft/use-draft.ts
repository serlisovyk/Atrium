import { useEffect, useRef, useState } from 'react'
import { stripUploadPlaceholders } from '@shared/utils/strip-upload-placeholders'
import { DRAFT_SAVE_DELAY_MS } from '../../constants'
import type { DraftBase, PendingWrite } from '../../types'
import { readDraft, removeDraft, writeDraft } from '../../utils'

export function useDraft(key: string) {
  const [draft] = useState(() => readDraft(key))

  const text = stripUploadPlaceholders(draft?.text ?? '')
  const restored = text === '' ? null : text
  const restoredBase = draft?.base

  const pendingRef = useRef<PendingWrite | null>(null)

  const flush = () => {
    const pending = pendingRef.current

    if (!pending) return

    clearTimeout(pending.timer)
    pendingRef.current = null
    writeDraft(key, pending.text, pending.base)
  }

  const save = (text: string, base?: DraftBase) => {
    if (pendingRef.current) clearTimeout(pendingRef.current.timer)

    pendingRef.current = {
      text,
      base,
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

  return { restored, restoredBase, save, discard }
}
