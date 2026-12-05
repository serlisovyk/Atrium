import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { HttpStatusCode } from 'axios'
import { afterEach, beforeEach } from 'vitest'
import { installBrowserStubs } from '@atrium/ui/testing'
import { i18n } from '@shared/i18n'
import { installRequestOrigin } from '@shared/testing/install-request-origin'
import { installWebLocks } from '@shared/testing/install-web-locks'
import { stubFetch } from '@shared/testing/stub-fetch'
import { stubMatchMedia } from '@shared/testing/stub-match-media'

installBrowserStubs()

installRequestOrigin()

installWebLocks()

window.scrollTo = () => undefined

beforeEach(async () => {
  stubMatchMedia()
  stubFetch(HttpStatusCode.Unauthorized, {})
  await i18n.changeLanguage('uk')
})

afterEach(cleanup)
