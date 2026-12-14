import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError } from '@atrium/ui'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'

export function LoadErrorSection() {
  const { t } = useTranslation()

  const samples = useShowcaseSamples()

  const [retries, setRetries] = useState(0)

  return (
    <>
      <ShowcaseExample title="Default, the retry button counts">
        <LoadError
          message={samples.description}
          retryLabel={t('common.retry')}
          onRetry={() => setRetries((count) => count + 1)}
        />
        <p>Retries: {retries}</p>
      </ShowcaseExample>
      <ShowcaseExample title="Long message">
        <LoadError
          message={samples.longText}
          retryLabel={t('common.retry')}
          onRetry={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
