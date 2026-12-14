import { Search } from 'lucide-react'
import { Button, ICON_STROKE_WIDTH, VisuallyHidden } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function VisuallyHiddenSection() {
  const samples = useShowcaseSamples()

  return (
    <ShowcaseExample title="The text is invisible but a screen reader reads it: an icon button named by it">
      <Button>
        <Search strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
        <VisuallyHidden>{samples.title}</VisuallyHidden>
      </Button>
    </ShowcaseExample>
  )
}
