import { installBrowserStubs } from '@atrium/ui/testing'
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { i18n } from '@shared/i18n'

installBrowserStubs()

beforeEach(async () => {
  await i18n.changeLanguage('uk')
})

afterEach(() => {
  cleanup()
})
