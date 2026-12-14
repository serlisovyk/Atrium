import { PopoverChip } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function PopoverChipSection() {
  const samples = useShowcaseSamples()

  return (
    <>
      <ShowcaseExample title="Empty">
        <PopoverChip label={samples.title}>
          <p>{samples.description}</p>
        </PopoverChip>
      </ShowcaseExample>
      <ShowcaseExample title="With a value">
        <PopoverChip label={samples.title} valueText={samples.options[1]}>
          <p>{samples.description}</p>
        </PopoverChip>
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <PopoverChip label={samples.title} valueText={samples.options[1]} hasError>
          <p>{samples.description}</p>
        </PopoverChip>
      </ShowcaseExample>
      <ShowcaseExample title="Long value and content">
        <PopoverChip label={samples.title} valueText={samples.longText}>
          <p>{samples.longText}</p>
        </PopoverChip>
      </ShowcaseExample>
    </>
  )
}
