import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FIELD_ERROR_CODE, type FieldErrors } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { getNextLabelColor, useCreateLabel, useLabelsQuery } from '@features/labels'
import { useWorkspace } from '@features/workspaces'
import { useUpdateTaskMutation } from '../../queries'
import type { TaskLabelsProps } from '../../types'

export function useTaskLabels({ task, projectKey }: TaskLabelsProps) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const {
    labels,
    isPending,
    isError,
    refetch: refetchLabels,
  } = useLabelsQuery(slug, projectKey)

  const { create } = useCreateLabel()

  const { updateTask, isPending: isSaving } = useUpdateTaskMutation(slug, projectKey)

  const [error, setError] = useState<string>()

  const isFailed = isError && labels === undefined

  const knownLabels = labels ?? []

  const labelIds = task.labelIds.filter((id) => {
    return knownLabels.some((label) => label.id === id)
  })

  const refetch = () => {
    void refetchLabels()
  }

  const describe = (fieldErrors: FieldErrors) => {
    if (fieldErrors.labelIds === FIELD_ERROR_CODE.INVALID) {
      return t('tasks.labels.invalid')
    }

    if (fieldErrors.name === FIELD_ERROR_CODE.NAME_TAKEN) {
      return t('errors.field.NAME_TAKEN')
    }

    return t('tasks.labels.saveError')
  }

  const run = async (action: () => Promise<unknown>) => {
    setError(undefined)

    try {
      await action()
    } catch (failure) {
      const { fieldErrors } = parseApiError(failure)

      if (fieldErrors.labelIds === FIELD_ERROR_CODE.INVALID) refetch()

      setError(describe(fieldErrors))
    }
  }

  const save = (ids: readonly string[]) => {
    return updateTask({ number: task.number, request: { labelIds: [...ids] } })
  }

  const change = (ids: readonly string[]) => run(() => save(ids))

  const createLabel = (name: string) => {
    return run(async () => {
      const { label } = await create({
        name,
        color: getNextLabelColor(knownLabels.length),
      })

      await save([...labelIds, label.id])
    })
  }

  return {
    labels: knownLabels,
    labelIds,
    error,
    isPending,
    isFailed,
    isSaving,
    refetch,
    change,
    createLabel,
  }
}
