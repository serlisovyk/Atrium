import { useWorkspace } from '@features/workspaces'
import { useUpdateCommentMutation } from '../../queries'
import type { CommentFormValues, EditCommentFormProps } from '../../types'

export function useEditComment({ comment, task, projectKey }: EditCommentFormProps) {
  const { slug } = useWorkspace()

  const { updateComment } = useUpdateCommentMutation(slug, projectKey, task.number)

  const update = ({ body }: CommentFormValues) => {
    return updateComment({ commentId: comment.id, request: { body } })
  }

  return { update }
}
