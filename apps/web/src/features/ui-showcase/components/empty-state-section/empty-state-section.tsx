import { Inbox } from 'lucide-react'
import { Button, EmptyState, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function EmptyStateSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Title only">
        <EmptyState title={samples.title} />
      </ShowcaseExample>
      <ShowcaseExample title="With a description, an icon and an action">
        <EmptyState
          title={samples.title}
          description={samples.description}
          icon={<Inbox strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />}
          action={<Button variant="primary">{samples.title}</Button>}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long text">
        <EmptyState title={samples.longText} description={samples.longText} />
      </ShowcaseExample>
    </>
  )
}
