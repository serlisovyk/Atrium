import { useState } from 'react'
import type { CopyState } from '../../types'

export function useCopyText() {
  const [state, setState] = useState<CopyState>('idle')

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  return { isCopied: state === 'copied', isFailed: state === 'failed', copy }
}
