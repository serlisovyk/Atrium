import { Button, Card } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function CardSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Default">
        <Card title={samples.title}>
          <p>{samples.description}</p>
        </Card>
      </ShowcaseExample>
      <ShowcaseExample title="With a footer">
        <Card title={samples.title} footer={<Button>{samples.title}</Button>}>
          <p>{samples.description}</p>
        </Card>
      </ShowcaseExample>
      <ShowcaseExample title="Long text">
        <Card title={samples.longText}>
          <p>{samples.longText}</p>
        </Card>
      </ShowcaseExample>
      <ShowcaseExample title="Empty">
        <Card title={samples.title} />
      </ShowcaseExample>
    </>
  )
}
