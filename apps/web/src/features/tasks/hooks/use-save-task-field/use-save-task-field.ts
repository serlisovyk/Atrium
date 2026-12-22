import { useTranslation } from 'react-i18next'
import { FIELD_ERROR_CODE, toFieldErrorCode, type Task } from '@atrium/shared'
import { useShowToast } from '@shared/toast'
import { useWorkspace } from '@features/workspaces'
import { useUpdateTaskMutation } from '../../queries'
import { taskFormSchema } from '../../schemas'
import type {
  SaveTaskFieldResult,
  TaskFieldName,
  TaskFormValues,
  TaskTextBase,
} from '../../types'
import { toTaskFormValues, toUpdateTaskRequest } from '../../utils'
import { getConflictTask } from '../../utils/get-conflict-task'
import { useEstimateUnits } from '../use-estimate-units'

export function useSaveTaskField(task: Task, projectKey: string) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const showToast = useShowToast()

  const { updateTask } = useUpdateTaskMutation(slug, projectKey)

  const units = useEstimateUnits()

  const saveField = async (
    name: TaskFieldName,
    value: string,
    base?: TaskTextBase,
  ): Promise<SaveTaskFieldResult> => {
    const values: TaskFormValues = {
      ...toTaskFormValues(task, units),
      [name]: value,
    }

    const parsed = taskFormSchema.safeParse(values, { error: toFieldErrorCode })

    if (!parsed.success) {
      const issue = parsed.error.issues.find(({ path }) => path[0] === name)

      return { failure: issue?.message ?? FIELD_ERROR_CODE.INVALID, isSaved: false }
    }

    const compared = base ? { ...task, [base.field]: base.text } : task
    const request = toUpdateTaskRequest(parsed.data, compared)

    if (Object.keys(request).length === 0) return { isSaved: true }

    try {
      const saved = await updateTask({ number: task.number, request, base })

      return { isSaved: true, updatedAt: saved.task.updatedAt }
    } catch (error) {
      const conflictTask = getConflictTask(error)

      if (conflictTask) return { isSaved: false, conflictTask }

      showToast(t('tasks.saveError'))

      return { isSaved: false }
    }
  }

  return { saveField }
}
