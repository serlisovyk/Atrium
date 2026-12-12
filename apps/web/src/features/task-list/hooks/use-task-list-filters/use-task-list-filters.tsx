import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  TASK_ASSIGNEE_FILTER,
  TASK_PRIORITY,
  TASK_SPRINT_FILTER,
} from '@atrium/shared'
import { LabelChip } from '@atrium/ui'
import { useLabelsQuery } from '@features/labels'
import { useMembersQuery } from '@features/members'
import { useSprintsQuery } from '@features/sprints'
import { StatusSwatch } from '@features/statuses'
import { useStatusesQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'
import {
  DEADLINE_OPTIONS,
  SEARCH_DEBOUNCE_MS,
  FILTER_FIELDS,
  SPRINT_FILTER_FIELD,
} from '../../constants'
import type {
  TaskListFilterChip,
  TaskListFilterField,
  TaskListFilterFieldView,
} from '../../types'
import { formatFilterValues, joinFilterValue, splitFilterValue } from '../../utils'
import { useTaskListSearch } from '../use-task-list-search'

export function useTaskListFilters(projectKey: string, hasSprints: boolean) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { search, change, reset } = useTaskListSearch()

  const { statuses } = useStatusesQuery(slug, projectKey)
  const { members } = useMembersQuery(slug)
  const { labels } = useLabelsQuery(slug, projectKey)
  const { sprints } = useSprintsQuery(slug, projectKey, hasSprints)

  const [text, setText] = useState(search.search ?? '')
  const [syncedSearch, setSyncedSearch] = useState(search.search)

  if (search.search !== syncedSearch) {
    setSyncedSearch(search.search)
    setText(search.search ?? '')
  }

  const trimmedText = text.trim()

  useEffect(() => {
    if (trimmedText === (search.search ?? '')) return

    const timer = setTimeout(() => {
      change({ search: trimmedText || undefined, page: undefined }, true)
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [trimmedText, search.search, change])

  const options = {
    statusId: (statuses ?? []).map(({ id, name, color }) => ({
      value: id,
      text: name,
      content: (
        <>
          <StatusSwatch color={color} />
          {name}
        </>
      ),
    })),
    assignee: [
      { value: TASK_ASSIGNEE_FILTER.ME, text: t('taskList.filters.me') },
      { value: TASK_ASSIGNEE_FILTER.NONE, text: t('tasks.options.unassigned') },
      ...(members ?? []).map(({ userId, name }) => ({
        value: userId,
        text: name,
      })),
    ],
    labelId: (labels ?? []).map(({ id, name, color }) => ({
      value: id,
      text: name,
      content: <LabelChip name={name} color={color} />,
    })),
    priority: Object.values(TASK_PRIORITY).map((priority) => ({
      value: priority,
      text: t(`tasks.options.priority.${priority}`),
    })),
    deadline: DEADLINE_OPTIONS.map(({ value, labelKey }) => ({
      value,
      text: t(labelKey),
    })),
    sprint: [
      { value: TASK_SPRINT_FILTER.NONE, text: t('taskList.filters.sprint.none') },
      {
        value: TASK_SPRINT_FILTER.ACTIVE,
        text: t('taskList.filters.sprint.active'),
      },
      ...(sprints ?? []).map(({ id, name }) => ({ value: id, text: name })),
    ],
  }

  const fields: TaskListFilterFieldView[] = FILTER_FIELDS.filter(({ field }) => {
    return hasSprints || field !== SPRINT_FILTER_FIELD
  }).map(({ field, labelKey }) => ({
    field,
    label: t(labelKey),
    options: options[field],
    value: splitFilterValue(search[field]),
  }))

  const chips = fields.flatMap(({ field, label, options: fieldOptions, value }) => {
    const texts = value.flatMap((item) => {
      return fieldOptions.find((option) => option.value === item)?.text ?? []
    })

    if (texts.length === 0) return []

    const chip: TaskListFilterChip = {
      field,
      label,
      text: formatFilterValues(texts),
    }

    return [chip]
  })

  const changeFilter = (field: TaskListFilterField, values: string[]) => {
    change({ [field]: joinFilterValue(values), page: undefined })
  }

  const removeFilter = (field: TaskListFilterField) => changeFilter(field, [])

  const resetFilters = () => {
    setText('')
    reset()
  }

  return {
    text,
    setText,
    fields,
    chips,
    changeFilter,
    removeFilter,
    resetFilters,
  }
}
