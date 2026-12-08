import { useState } from 'react'
import { parseApiError } from '@shared/api'
import { toFormErrorKind, type FormErrorKind } from '@shared/forms'
import { useWorkspace } from '@features/workspaces'
import {
  useAddProjectGuestMutation,
  useRemoveProjectGuestMutation,
} from '../../queries'
import { useProject } from '../use-project'

export function useProjectGuestActions() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { addGuest, isPending: isAdding } = useAddProjectGuestMutation(slug, key)
  const { removeGuest, isPending: isRemoving } = useRemoveProjectGuestMutation(
    slug,
    key,
  )

  const [errorKind, setErrorKind] = useState<FormErrorKind>()

  const isPending = isAdding || isRemoving

  const run = async (action: () => Promise<unknown>) => {
    setErrorKind(undefined)

    try {
      await action()
    } catch (error) {
      setErrorKind(toFormErrorKind(parseApiError(error).code))
    }
  }

  const add = (userId: string) => run(() => addGuest({ userId }))

  const remove = (userId: string) => run(() => removeGuest(userId))

  return { errorKind, isPending, add, remove }
}
