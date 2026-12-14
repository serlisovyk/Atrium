import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MultiSelectField } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function MultiSelectFieldSection() {
  const { t } = useTranslation()

  const samples = useShowcaseSamples()

  const [selected, setSelected] = useState<string[]>(['0'])
  const [extra, setExtra] = useState<string[]>([])

  const base = samples.options.map((text, index) => ({
    value: String(index),
    text,
  }))

  const options = [...base, ...extra.map((text) => ({ value: text, text }))]

  const common = {
    options,
    removeText: (name: string) => t('common.filters.remove', { name }),
    emptyText: t('common.filters.empty'),
  }

  return (
    <>
      <ShowcaseExample title="Default, with creating a new option">
        <MultiSelectField
          {...common}
          label={samples.title}
          value={selected}
          placeholder={samples.description}
          createText={(text) => `+ ${text}`}
          onChange={setSelected}
          onCreate={(text) => {
            setExtra((current) => [...current, text])
            setSelected((current) => [...current, text])
          }}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With a limit and a hint">
        <MultiSelectField
          {...common}
          label={samples.title}
          value={['0', '1']}
          max={2}
          limitText={samples.description}
          hint={samples.description}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an error">
        <MultiSelectField
          {...common}
          label={samples.title}
          value={[]}
          error={samples.description}
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Busy">
        <MultiSelectField
          {...common}
          label={samples.title}
          value={['1']}
          isBusy
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <MultiSelectField
          {...common}
          label={samples.title}
          value={['1']}
          disabled
          onChange={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Long values">
        <MultiSelectField
          {...common}
          label={samples.title}
          options={[{ value: 'long', text: samples.longText }, ...base]}
          value={['long', '0']}
          onChange={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
