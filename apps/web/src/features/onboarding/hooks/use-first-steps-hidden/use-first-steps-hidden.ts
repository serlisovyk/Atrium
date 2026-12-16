import { useState } from 'react'
import { hideFirstSteps, readFirstStepsHidden } from '@shared/first-steps'
import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'

export function useFirstStepsHidden() {
  const { user } = useSessionQuery()

  const { id: workspaceId } = useWorkspace()

  const userId = user?.id

  const scope = `${userId}.${workspaceId}`

  const readHidden = () => {
    return userId === undefined || readFirstStepsHidden(userId, workspaceId)
  }

  const [state, setState] = useState({ scope, isHidden: readHidden() })

  const isHidden = state.scope === scope ? state.isHidden : readHidden()

  const hide = () => {
    setState({ scope, isHidden: true })

    if (userId !== undefined) hideFirstSteps(userId, workspaceId)
  }

  return { isHidden, hide }
}
