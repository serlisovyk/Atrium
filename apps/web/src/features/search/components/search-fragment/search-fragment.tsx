import { Highlight } from '@atrium/ui'
import type { SearchFragmentProps } from '../../types'
import { toKeyedFragment } from '../../utils'

export function SearchFragment({ pieces }: SearchFragmentProps) {
  return toKeyedFragment(pieces).map(({ offset, text, isMatch }) => {
    if (!isMatch) return text

    return <Highlight key={offset} text={text} query={text} />
  })
}
