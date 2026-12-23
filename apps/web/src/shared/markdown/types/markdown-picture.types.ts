import type { PropsWithChildren } from 'react'

export interface MarkdownPictureProps {
  src?: string
  alt?: string
}

export interface MarkdownStoredPictureProps {
  url: string
  alt: string
}

export interface MarkdownPicturesProps extends PropsWithChildren {
  slug: string
  ids: readonly string[]
}

export type PictureState = 'loading' | 'loaded' | 'failed'
