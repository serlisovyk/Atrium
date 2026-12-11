import type { Sprint } from '@atrium/shared'
import type { FormFieldSelectOption, FormFieldTextOption } from '@shared/forms'
import { NO_SPRINT_VALUE, OPEN_SPRINT_STATES } from '../../constants'

export function getSprintOptions(
  sprints: readonly Sprint[],
  currentSprintId: string | null,
): readonly FormFieldSelectOption[] {
  const choices = sprints.filter(({ id, state }) => {
    return id === currentSprintId || OPEN_SPRINT_STATES.includes(state)
  })

  const sprintOptions = choices.map<FormFieldTextOption>(({ id, name }) => ({
    value: id,
    text: name,
  }))

  return [
    { value: NO_SPRINT_VALUE, label: 'tasks.options.backlog' },
    ...sprintOptions,
  ]
}
