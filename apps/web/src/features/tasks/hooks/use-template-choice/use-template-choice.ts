import { useState } from 'react'
import { useWorkspace } from '@features/workspaces'
import { NO_TEMPLATE_VALUE } from '../../constants'
import { useTaskTemplatesQuery } from '../../queries'
import { useIsCreateTaskFromTemplate } from '../use-is-create-task-from-template'

export function useTemplateChoice(projectKey: string) {
  const { slug } = useWorkspace()

  const { templates = [] } = useTaskTemplatesQuery(slug, projectKey)

  const isFromTemplate = useIsCreateTaskFromTemplate()

  const [pickedId, setPickedId] = useState<string>()

  const [firstTemplate] = templates

  if (pickedId === undefined && isFromTemplate && firstTemplate) {
    setPickedId(firstTemplate.id)
  }

  const chosen = templates.find(({ id }) => id === pickedId)

  const choiceKey = pickedId ?? NO_TEMPLATE_VALUE

  return { templates, chosen, choiceKey, isFromTemplate, choose: setPickedId }
}
