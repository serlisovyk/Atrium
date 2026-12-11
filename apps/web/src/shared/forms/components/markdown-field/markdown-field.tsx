import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SegmentedSwitch, TextareaField } from '@atrium/ui'
import { Markdown } from '@shared/markdown'
import type { MarkdownFieldProps, MarkdownMode } from '../../types'
import styles from './markdown-field.module.css'

export function MarkdownField(props: MarkdownFieldProps) {
  const { registration, label, hint, error, isDisabled } = props
  const { isAutoFocus, describedBy } = props
  const { ref, ...textareaProps } = registration

  const { t } = useTranslation()

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const [mode, setMode] = useState<MarkdownMode>('edit')
  const [preview, setPreview] = useState('')

  const isPreview = mode === 'preview'

  const handleModeChange = (nextMode: MarkdownMode) => {
    if (nextMode === 'preview') setPreview(textareaRef.current?.value ?? '')

    setMode(nextMode)
  }

  const bindTextarea = (element: HTMLTextAreaElement | null) => {
    textareaRef.current = element
    ref(element)
  }

  return (
    <div className={styles.field}>
      <TextareaField
        {...textareaProps}
        ref={bindTextarea}
        label={label}
        hint={hint}
        error={error}
        disabled={isDisabled}
        aria-describedby={describedBy}
        data-autofocus={isAutoFocus || undefined}
        isCollapsed={isPreview}
        action={
          <SegmentedSwitch
            label={t('forms.markdown.mode')}
            options={[
              { value: 'edit', label: t('forms.markdown.edit') },
              { value: 'preview', label: t('forms.markdown.preview') },
            ]}
            value={mode}
            onChange={handleModeChange}
          />
        }
      />
      {isPreview && (
        <div className={styles.preview}>
          <Markdown>{preview}</Markdown>
        </div>
      )}
    </div>
  )
}
