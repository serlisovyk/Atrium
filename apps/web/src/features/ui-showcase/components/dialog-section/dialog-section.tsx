import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog } from '@atrium/ui'
import { SHOWCASE_DIALOG_SIZES } from '../../constants'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function DialogSection() {
  const { t } = useTranslation()

  const samples = useShowcaseSamples()

  const [size, setSize] = useState<(typeof SHOWCASE_DIALOG_SIZES)[number] | null>(
    null,
  )
  const [isLongOpen, setIsLongOpen] = useState(false)
  const [isTopOpen, setIsTopOpen] = useState(false)

  const paragraphs = Array.from({ length: 12 }, (_value, index) => index)

  return (
    <>
      <ShowcaseExample title="Sizes, Escape and the close button close it">
        {SHOWCASE_DIALOG_SIZES.map((item) => (
          <Button key={item} onClick={() => setSize(item)}>
            {item}
          </Button>
        ))}
        <Dialog
          title={samples.title}
          size={size ?? 'medium'}
          closeLabel={t('shell.close')}
          isOpen={size !== null}
          onClose={() => setSize(null)}
        >
          <p>{samples.description}</p>
          <p>{samples.longText}</p>
        </Dialog>
      </ShowcaseExample>
      <ShowcaseExample title="Placement: at the top of the screen">
        <Button onClick={() => setIsTopOpen(true)}>Open</Button>
        <Dialog
          title={samples.title}
          placement="top"
          closeLabel={t('shell.close')}
          isOpen={isTopOpen}
          onClose={() => setIsTopOpen(false)}
        >
          <p>{samples.description}</p>
        </Dialog>
      </ShowcaseExample>
      <ShowcaseExample title="Long content scrolls, a header content">
        <Button onClick={() => setIsLongOpen(true)}>Open</Button>
        <Dialog
          title={samples.longText}
          headerContent={<span>{samples.description}</span>}
          closeLabel={t('shell.close')}
          isOpen={isLongOpen}
          onClose={() => setIsLongOpen(false)}
        >
          {paragraphs.map((paragraph) => (
            <p key={paragraph}>{samples.longText}</p>
          ))}
        </Dialog>
      </ShowcaseExample>
    </>
  )
}
