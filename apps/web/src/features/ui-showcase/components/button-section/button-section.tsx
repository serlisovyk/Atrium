import { Button } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function ButtonSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Variants">
        <Button variant="primary">{samples.title}</Button>
        <Button variant="secondary">{samples.title}</Button>
        <Button variant="ghost">{samples.title}</Button>
        <Button variant="danger">{samples.title}</Button>
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <Button variant="primary" disabled>
          {samples.title}
        </Button>
        <Button variant="secondary" disabled>
          {samples.title}
        </Button>
        <Button variant="ghost" disabled>
          {samples.title}
        </Button>
        <Button variant="danger" disabled>
          {samples.title}
        </Button>
      </ShowcaseExample>
      <ShowcaseExample title="As a link">
        <Button variant="primary" href="#button">
          {samples.title}
        </Button>
        <Button href="#button">{samples.title}</Button>
      </ShowcaseExample>
      <ShowcaseExample title="Long text">
        <Button>{samples.longText}</Button>
      </ShowcaseExample>
    </>
  )
}
