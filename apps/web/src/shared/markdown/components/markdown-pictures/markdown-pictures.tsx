import { PictureLinksContext } from '../../contexts'
import { usePictureLinksQuery } from '../../queries'
import type { MarkdownPicturesProps } from '../../types'

export function MarkdownPictures({ slug, ids, children }: MarkdownPicturesProps) {
  const { links, isPending } = usePictureLinksQuery(slug, ids)

  const urls = new Map<string, string>()

  for (const { id, url } of links ?? []) {
    urls.set(id, url)
  }

  return (
    <PictureLinksContext value={{ urls, isPending }}>{children}</PictureLinksContext>
  )
}
