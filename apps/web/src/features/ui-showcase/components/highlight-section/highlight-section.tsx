import { Highlight } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function HighlightSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="A match">
        <p>
          <Highlight text={samples.options[1] ?? ''} query={samples.query} />
        </p>
      </ShowcaseExample>
      <ShowcaseExample title="Several matches in a long text">
        <p>
          <Highlight text={samples.longText} query={samples.query.slice(0, 2)} />
        </p>
      </ShowcaseExample>
      <ShowcaseExample title="No match and no query">
        <p>
          <Highlight text={samples.title} query="zzz" />
        </p>
        <p>
          <Highlight text={samples.title} />
        </p>
      </ShowcaseExample>
    </>
  )
}
