import { useWorkspace } from '@features/workspaces'
import { useCreateCommentMutation } from '../../queries'
import type { CommentFormProps, CommentFormValues } from '../../types'

export function useCreateComment({ task, projectKey }: CommentFormProps) {
  const { slug } = useWorkspace()

  const { createComment } = useCreateCommentMutation(slug, projectKey, task.number)

  const create = ({ body }: CommentFormValues) => createComment({ body })

  return { create }
}
