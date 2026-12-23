import { useState } from 'react'
import type { MarkdownStoredPictureProps, PictureState } from '../../types'
import { MarkdownUnavailablePicture } from '../markdown-unavailable-picture'
import styles from './markdown-stored-picture.module.css'

export function MarkdownStoredPicture({ url, alt }: MarkdownStoredPictureProps) {
  const [state, setState] = useState<PictureState>('loading')

  if (state === 'failed') return <MarkdownUnavailablePicture />

  return (
    <span className={styles.frame} data-loading={state === 'loading' || undefined}>
      <img
        src={url}
        alt={alt}
        className={styles.picture}
        onLoad={() => setState('loaded')}
        onError={() => setState('failed')}
      />
    </span>
  )
}
