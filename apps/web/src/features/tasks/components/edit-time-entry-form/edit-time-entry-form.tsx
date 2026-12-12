import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { Form } from '@shared/forms'
import { TIME_ENTRY_FIELDS } from '../../constants'
import { useEditTimeEntry, useEstimateUnits } from '../../hooks'
import { timeEntryFormSchema } from '../../schemas'
import type { EditTimeEntryFormProps } from '../../types'
import { formatEstimate } from '../../utils'
import styles from './edit-time-entry-form.module.css'

export function EditTimeEntryForm(props: EditTimeEntryFormProps) {
  const { entry, onClose } = props

  const { t } = useTranslation()

  const editRef = useRef<HTMLDivElement>(null)

  const units = useEstimateUnits()

  const { update } = useEditTimeEntry(props)

  useEffect(() => {
    editRef.current?.querySelector('input')?.focus()
  }, [])

  useEffect(() => {
    const edit = editRef.current

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return

      event.preventDefault()
      event.stopPropagation()
      onClose()
    }

    edit?.addEventListener('keydown', handleKeyDown)

    return () => edit?.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div ref={editRef} className={styles.edit}>
      <Form
        schema={timeEntryFormSchema}
        defaultValues={{
          duration: formatEstimate(entry.minutes, units),
          date: entry.date,
          note: entry.note,
        }}
        fields={TIME_ENTRY_FIELDS}
        submitLabel="tasks.time.edit.submit"
        onSubmit={update}
        onSuccess={onClose}
      />
      <Button variant="ghost" className={styles.cancel} onClick={onClose}>
        {t('common.cancel')}
      </Button>
    </div>
  )
}
