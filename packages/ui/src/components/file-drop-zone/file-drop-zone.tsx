import { Upload } from 'lucide-react'
import { useId } from 'react'
import { ICON_STROKE_WIDTH } from '../../constants'
import type { FileDropZoneProps } from '../../types'
import { joinIds } from '../text-field/utils'
import styles from './file-drop-zone.module.css'
import { useFileDropZone } from './hooks'

export function FileDropZone(props: FileDropZoneProps) {
  const {
    label,
    description,
    labels,
    accept,
    maxSize,
    onFile,
    progress,
    error,
    disabled,
    className,
  } = props

  const generatedId = useId()

  const labelId = `${generatedId}-label`
  const descriptionId = `${generatedId}-description`
  const errorId = `${generatedId}-error`

  const isBusy = progress !== undefined

  const {
    inputRef,
    isDragging,
    rejection,
    openPicker,
    onInputChange,
    onDragOver,
    onDragLeave,
    onDrop,
  } = useFileDropZone({
    accept,
    maxSize,
    onFile,
    isLocked: Boolean(disabled) || isBusy,
  })

  const message = rejection ? labels[rejection] : error

  const wrapperClassNames = [styles.wrapper, className].filter(Boolean).join(' ')

  return (
    <div className={wrapperClassNames}>
      <button
        type="button"
        className={styles.zone}
        disabled={disabled}
        aria-labelledby={labelId}
        aria-describedby={joinIds(descriptionId, message && errorId)}
        aria-busy={isBusy || undefined}
        data-dragging={isDragging || undefined}
        data-invalid={Boolean(message) || undefined}
        onClick={openPicker}
        onDragEnter={onDragOver}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <Upload
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <span id={labelId} className={styles.label}>
          {label}
        </span>
        <span id={descriptionId} className={styles.description}>
          {description}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        onChange={onInputChange}
      />
      {isBusy && (
        <progress
          className={styles.progress}
          max={100}
          value={progress}
          aria-label={labels.progress}
        />
      )}
      {message && (
        <p id={errorId} role="alert" className={styles.error}>
          {message}
        </p>
      )}
    </div>
  )
}
