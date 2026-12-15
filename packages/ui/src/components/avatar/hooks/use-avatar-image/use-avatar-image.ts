import { useState } from 'react'
import type { AvatarImageHandlers, AvatarImageState } from '../../../../types'

export function useAvatarImage(src: string | undefined): AvatarImageHandlers {
  const [state, setState] = useState<AvatarImageState>({ src, status: 'loading' })

  const status = state.src === src ? state.status : 'loading'

  return {
    status,
    onLoad: () => setState({ src, status: 'loaded' }),
    onError: () => setState({ src, status: 'failed' }),
  }
}
