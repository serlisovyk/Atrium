import { Button, Tooltip } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function TooltipSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Placements, on hover and on focus">
        <Tooltip label={samples.title} placement="right">
          <Button>Right</Button>
        </Tooltip>
        <Tooltip label={samples.title} placement="bottom">
          <Button>Bottom</Button>
        </Tooltip>
        <Tooltip label={samples.title} placement="top">
          <Button>Top</Button>
        </Tooltip>
      </ShowcaseExample>
      <ShowcaseExample title="With a hint">
        <Tooltip label={samples.title} hint="Ctrl K" placement="bottom">
          <Button>Hint</Button>
        </Tooltip>
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <Tooltip label={samples.title} isDisabled placement="bottom">
          <Button>No tooltip</Button>
        </Tooltip>
      </ShowcaseExample>
      <ShowcaseExample title="Long text">
        <Tooltip label={samples.longText} placement="bottom">
          <Button>Long</Button>
        </Tooltip>
      </ShowcaseExample>
    </>
  )
}
