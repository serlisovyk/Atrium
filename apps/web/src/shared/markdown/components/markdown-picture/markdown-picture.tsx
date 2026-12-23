import { use } from 'react'
import { useTranslation } from 'react-i18next'
import { FILE_REFERENCE_SCHEME } from '@atrium/shared'
import { PictureLinksContext } from '../../contexts'
import type { MarkdownPictureProps } from '../../types'
import { getPictureId } from '../../utils'
import { MarkdownExternalPicture } from '../markdown-external-picture'
import { MarkdownStoredPicture } from '../markdown-stored-picture'
import { MarkdownUnavailablePicture } from '../markdown-unavailable-picture'
import styles from './markdown-picture.module.css'

export function MarkdownPicture({ src = '', alt = '' }: MarkdownPictureProps) {
  const { t } = useTranslation()

  const links = use(PictureLinksContext)

  if (!src.startsWith(FILE_REFERENCE_SCHEME)) {
    return <MarkdownExternalPicture src={src} alt={alt} />
  }

  const id = getPictureId(src)

  if (!links || !id) return <MarkdownUnavailablePicture />

  const url = links.urls.get(id)

  if (url) return <MarkdownStoredPicture key={url} url={url} alt={alt} />

  if (!links.isPending) return <MarkdownUnavailablePicture />

  return (
    <span
      role="img"
      aria-label={t('markdown.picture.loading')}
      className={styles.placeholder}
    />
  )
}
