import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { useOpenCreateTask } from '@features/tasks'
import { useOpenSearch } from '@features/search'
import { useOpenWorkspace } from '@features/workspaces'
import { isEditableTarget } from '@shared/utils/is-editable-target'
import { SEQUENCE_TIMEOUT_MS } from '../../constants'
import type { PendingKey, Shortcut, ShortcutsHostProps } from '../../types'
import {
  hasOpenDialog,
  isGlobalShortcut,
  matchShortcut,
  startsSequence,
} from '../../utils'
import { useAvailableShortcuts } from '../use-available-shortcuts'
import { useOpenShortcuts } from '../use-open-shortcuts'

export function useShortcuts({ isEnabled, onToggleSidebar }: ShortcutsHostProps) {
  const navigate = useNavigate()
  const workspace = useOpenWorkspace()
  const shortcuts = useAvailableShortcuts()
  const openShortcuts = useOpenShortcuts()
  const openSearch = useOpenSearch()
  const openCreateTask = useOpenCreateTask()

  const pendingRef = useRef<PendingKey | null>(null)

  useEffect(() => {
    if (!isEnabled) return

    const run = ({ action }: Shortcut) => {
      if (action.kind === 'toggleSidebar') onToggleSidebar()

      if (action.kind === 'openShortcuts') openShortcuts()

      if (action.kind === 'openSearch') openSearch()

      if (action.kind === 'newTask') openCreateTask()

      if (action.kind === 'navigate' && workspace) {
        void navigate({ to: action.route, params: { slug: workspace.slug } })
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey) return

      const globalShortcut = matchShortcut(
        event,
        shortcuts.filter(isGlobalShortcut),
        undefined,
      )

      if (globalShortcut) {
        event.preventDefault()
        run(globalShortcut)

        return
      }

      if (isEditableTarget(event.target) || hasOpenDialog()) return

      const pending = pendingRef.current

      pendingRef.current = null

      const isPending =
        pending !== null && Date.now() - pending.pressedAt <= SEQUENCE_TIMEOUT_MS

      const shortcut = matchShortcut(
        event,
        shortcuts,
        isPending ? pending.code : undefined,
      )

      if (shortcut) {
        event.preventDefault()
        run(shortcut)

        return
      }

      if (startsSequence(event, shortcuts)) {
        pendingRef.current = { code: event.code, pressedAt: Date.now() }
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [
    isEnabled,
    workspace,
    shortcuts,
    navigate,
    onToggleSidebar,
    openShortcuts,
    openSearch,
    openCreateTask,
  ])
}
