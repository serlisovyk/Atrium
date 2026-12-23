import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { SegmentedSwitch, TextareaField } from '@atrium/ui'
import { Markdown } from '@shared/markdown'
import { PictureInsertStatus, usePictureInsert } from '@shared/picture-insert'
import { useMentionAutocomplete } from '../../hooks'
import { MentionSuggestions } from '../mention-suggestions'
import type { MarkdownFieldProps, MarkdownMode } from '../../types'
import styles from './markdown-field.module.css'

export function MarkdownField(props: MarkdownFieldProps) {
  const { registration, label, hint, error, isDisabled } = props
  const { isAutoFocus, describedBy } = props
  const { ref, onChange, onBlur, ...textareaProps } = registration

  const { t } = useTranslation()

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  const [mode, setMode] = useState<MarkdownMode>('edit')
  const [preview, setPreview] = useState('')

  const mentions = useMentionAutocomplete({ textareaRef })

  const pictures = usePictureInsert()

  const isPreview = mode === 'preview'

  const handleModeChange = (nextMode: MarkdownMode) => {
    if (nextMode === 'preview') {
      setPreview(textareaRef.current?.value ?? '')
      mentions.close()
    }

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
        aria-autocomplete={mentions.isEnabled ? 'list' : undefined}
        aria-controls={mentions.isOpen ? mentions.listId : undefined}
        aria-activedescendant={
          mentions.isOpen ? mentions.optionId(mentions.activeIndex) : undefined
        }
        data-autofocus={isAutoFocus || undefined}
        isCollapsed={isPreview}
        onChange={(event) => {
          void onChange(event)
          mentions.sync(event.currentTarget)

          if (isPreview) {
            setPreview(event.currentTarget.value)
          }
        }}
        onPaste={pictures.handlePaste}
        onDragEnterCapture={pictures.handleDragOver}
        onDragOverCapture={pictures.handleDragOver}
        onDropCapture={pictures.handleDrop}
        onSelect={(event) => mentions.sync(event.currentTarget)}
        onKeyDown={mentions.handleKeyDown}
        onBlur={(event) => {
          void onBlur(event)
          mentions.close()
        }}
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
      <PictureInsertStatus
        isUploading={pictures.isUploading}
        failures={pictures.failures}
      />
      {mentions.isOpen && (
        <MentionSuggestions
          listId={mentions.listId}
          candidates={mentions.candidates}
          activeIndex={mentions.activeIndex}
          label={t('forms.markdown.mentions')}
          listRef={mentions.listRef}
          optionId={mentions.optionId}
          onChoose={mentions.choose}
          onHover={mentions.setActiveIndex}
          onReachEnd={mentions.loadMore}
        />
      )}
      {isPreview && (
        <div className={styles.preview}>
          <Markdown>{preview}</Markdown>
        </div>
      )}
    </div>
  )
}
