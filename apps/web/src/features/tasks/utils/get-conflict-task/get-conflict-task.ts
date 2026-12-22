import { isAxiosError } from 'axios'
import { taskEditConflictSchema } from '../../schemas'

export function getConflictTask(error: unknown) {
  if (!isAxiosError(error)) return

  const body = taskEditConflictSchema.safeParse(error.response?.data)

  return body.data?.error.details.task
}
