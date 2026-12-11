import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TASK_ASSIGNEE_FILTER, TASK_PRIORITY } from '@atrium/shared'
import { LabelChip } from '@atrium/ui'
import { useLabelsQuery } from '@features/labels'
import { useMembersQuery } from '@features/members'
import { StatusSwatch } from '@features/statuses'
import { useStatusesQuery } from '@features/tasks'
import { useWorkspace } from '@features/workspaces'
import { DEADLINE_OPTIONS, SEARCH_DEBOUNCE_MS } from '../../constants'
import type { TaskListFilterField } from '../../types'
import { joinFilterValue, splitFilterValue } from '../../utils'
import { useTaskListSearch } from '../use-task-list-search'

export function useTaskListFilters(projectKey: string) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { search, isFiltered, change, reset } = useTaskListSearch()

  const { statuses } = useStatusesQuery(slug, projectKey)
  const { members } = useMembersQuery(slug)
  const { labels } = useLabelsQuery(slug, projectKey)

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
  }

  const changeFilter = (field: TaskListFilterField, values: string[]) => {
    change({ [field]: joinFilterValue(values), page: undefined })
  }

  const valueOf = (field: TaskListFilterField) => {
    return splitFilterValue(search[field])
  }

  const resetFilters = () => {
    setText('')
    reset()
  }

  return {
    text,
    setText,
    options,
    isFiltered,
    valueOf,
    changeFilter,
    resetFilters,
  }
}
