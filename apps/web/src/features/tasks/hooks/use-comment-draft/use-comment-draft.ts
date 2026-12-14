import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTaskDraft } from '../use-task-draft'
import type { CommentFormProps, CommentFormValues } from '../../types'

export function useCommentDraft({ task }: CommentFormProps) {
  const { restored, save, discard } = useTaskDraft(task, 'comment')

  const formRef = useRef<HTMLDivElement>(null)

  const [isRestored, setIsRestored] = useState(restored !== null)
  const [cancelCount, setCancelCount] = useState(0)

  const initialValues =
    restored !== null && cancelCount === 0 ? { body: restored } : undefined

  const saveDraft = ({ body }: CommentFormValues) => save(body)

  const finishDraft = () => {
    discard()
    setIsRestored(false)
  }

  const cancelDraft = () => {
    flushSync(() => {
      finishDraft()
      setCancelCount((count) => count + 1)
    })

    formRef.current?.querySelector('textarea')?.focus()
  }

  return {
    formRef,
    formKey: cancelCount,
    initialValues,
    isRestored,
    saveDraft,
    finishDraft,
    cancelDraft,
  }
}
