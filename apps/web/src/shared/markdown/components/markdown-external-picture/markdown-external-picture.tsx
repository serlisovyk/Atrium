import { use } from 'react'
import { InsideLinkContext } from '../../contexts'
import type { MarkdownPictureProps } from '../../types'

export function MarkdownExternalPicture({ src, alt }: MarkdownPictureProps) {
  const isInsideLink = use(InsideLinkContext)

  const text = alt === '' ? src : alt

  if (!src || isInsideLink) return <span>{text}</span>

  return (
    <a href={src} target="_blank" rel="noopener noreferrer">
      {text}
    </a>
  )
}
