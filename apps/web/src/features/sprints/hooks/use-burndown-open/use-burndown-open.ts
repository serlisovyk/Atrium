import { useState } from 'react'
import { storage } from '@shared/utils/local-storage'
import { useWorkspace } from '@features/workspaces'
import { BURNDOWN_STORAGE_PREFIX } from '../../constants'
import { burndownStateSchema } from '../../schemas'

export function useBurndownOpen(projectKey: string, isRemembered: boolean) {
  const { slug } = useWorkspace()

  const storageKey = `${BURNDOWN_STORAGE_PREFIX}.${slug}.${projectKey}`

  const readOpen = () => {
    return isRemembered && storage.read(storageKey, burndownStateSchema) === 'open'
  }

  const [state, setState] = useState({ storageKey, isOpen: readOpen() })

  const isOpen = state.storageKey === storageKey ? state.isOpen : readOpen()

  const toggle = () => {
    const nextIsOpen = !isOpen

    setState({ storageKey, isOpen: nextIsOpen })

    if (isRemembered) storage.write(storageKey, nextIsOpen ? 'open' : 'closed')
  }

  return { isOpen, toggle }
}
