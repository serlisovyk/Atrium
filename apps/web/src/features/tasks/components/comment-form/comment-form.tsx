import { DraftNote } from '@shared/drafts'
import { Form } from '@shared/forms'
import { COMMENT_DEFAULT_VALUES, COMMENT_FIELDS } from '../../constants'
import { useCommentDraft, useCreateComment } from '../../hooks'
import { commentFormSchema } from '../../schemas'
import type { CommentFormProps } from '../../types'
import styles from './comment-form.module.css'

export function CommentForm(props: CommentFormProps) {
  const { create } = useCreateComment(props)

  const {
    formRef,
    formKey,
    initialValues,
    isRestored,
    saveDraft,
    finishDraft,
    cancelDraft,
  } = useCommentDraft(props)

  return (
    <div ref={formRef} className={styles.comment}>
      {isRestored && <DraftNote onDiscard={cancelDraft} />}
      <Form
        key={formKey}
        schema={commentFormSchema}
        defaultValues={COMMENT_DEFAULT_VALUES}
        initialValues={initialValues}
        fields={COMMENT_FIELDS}
        submitLabel="tasks.feed.submit"
        onSubmit={create}
        onChange={saveDraft}
        onSuccess={finishDraft}
        isResetOnSuccess
      />
    </div>
  )
}
