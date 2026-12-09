import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useUpdateLabelMutation } from '../../queries'
import type { LabelFormValues } from '../../types'

export function useUpdateLabel(labelId: string) {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { updateLabel } = useUpdateLabelMutation(slug, key)

  const update = (values: LabelFormValues) => {
    return updateLabel({ labelId, request: values })
  }

  return { update }
}
