import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { Form } from '@shared/forms'
import { COMMENT_FIELDS } from '../../constants'
import { useEditComment } from '../../hooks'
import { commentFormSchema } from '../../schemas'
import type { EditCommentFormProps } from '../../types'
import styles from './edit-comment-form.module.css'

export function EditCommentForm(props: EditCommentFormProps) {
  const { comment, onClose } = props

  const { t } = useTranslation()

  const { update } = useEditComment(props)

  return (
    <div className={styles.edit}>
      <Form
        schema={commentFormSchema}
        defaultValues={{ body: comment.body }}
        fields={COMMENT_FIELDS}
        submitLabel="tasks.feed.edit.submit"
        onSubmit={update}
        onSuccess={onClose}
      />
      <Button variant="ghost" onClick={onClose}>
        {t('common.cancel')}
      </Button>
    </div>
  )
}
