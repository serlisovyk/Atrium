import { Form } from '@shared/forms'
import { COMMENT_DEFAULT_VALUES, COMMENT_FIELDS } from '../../constants'
import { useCreateComment } from '../../hooks'
import { commentFormSchema } from '../../schemas'
import type { CommentFormProps } from '../../types'

export function CommentForm(props: CommentFormProps) {
  const { create } = useCreateComment(props)

  return (
    <Form
      schema={commentFormSchema}
      defaultValues={COMMENT_DEFAULT_VALUES}
      fields={COMMENT_FIELDS}
      submitLabel="tasks.feed.submit"
      onSubmit={create}
      isResetOnSuccess
    />
  )
}
