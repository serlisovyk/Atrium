import { useNavigate } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { useIsDesktop, useOpenWorkspace, useToggleSidebar } from '@app/layout/hooks'
import { isEditableTarget } from '@app/layout/utils'
import { SEQUENCE_TIMEOUT_MS } from '../../constants'
import type { PendingKey, Shortcut } from '../../types'
import { hasOpenDialog, matchShortcut, startsSequence } from '../../utils'
import { useAvailableShortcuts } from '../use-available-shortcuts'
import { useOpenShortcuts } from '../use-open-shortcuts'

export function useShortcuts() {
  const navigate = useNavigate()
  const workspace = useOpenWorkspace()
  const shortcuts = useAvailableShortcuts()
  const isDesktop = useIsDesktop()
  const toggleSidebar = useToggleSidebar()
  const openShortcuts = useOpenShortcuts()

  const pendingRef = useRef<PendingKey | null>(null)

  useEffect(() => {
    if (!isDesktop) return

    const run = ({ action }: Shortcut) => {
      if (action.kind === 'toggleSidebar') toggleSidebar()

      if (action.kind === 'openShortcuts') openShortcuts()

      if (action.kind === 'navigate' && workspace) {
        void navigate({ to: action.route, params: { slug: workspace.slug } })
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const isIgnored =
        event.repeat ||
        event.altKey ||
        isEditableTarget(event.target) ||
        hasOpenDialog()

      if (isIgnored) return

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
  }, [isDesktop, workspace, shortcuts, navigate, toggleSidebar, openShortcuts])
}
