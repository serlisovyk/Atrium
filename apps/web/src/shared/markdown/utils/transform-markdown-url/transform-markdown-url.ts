import { defaultUrlTransform, type UrlTransform } from 'react-markdown'
import { FILE_REFERENCE_SCHEME } from '@atrium/shared'

export const transformMarkdownUrl: UrlTransform = (url, _key, node) => {
  const isStoredPicture =
    node.tagName === 'img' && url.startsWith(FILE_REFERENCE_SCHEME)

  if (isStoredPicture) return url

  return defaultUrlTransform(url)
}
