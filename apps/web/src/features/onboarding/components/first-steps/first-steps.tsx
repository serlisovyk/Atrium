import { EDITOR_ROLES, useWorkspace } from '@features/workspaces'
import { useFirstStepsHidden } from '../../hooks'
import { FirstStepsCard } from '../first-steps-card'

export function FirstSteps() {
  const { role } = useWorkspace()

  const { isHidden, hide } = useFirstStepsHidden()

  if (isHidden || !EDITOR_ROLES.includes(role)) return

  return <FirstStepsCard onHide={hide} />
}
