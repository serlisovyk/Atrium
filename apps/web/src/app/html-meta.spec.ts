import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, test } from 'vitest'

const WEB_ROOT = process.cwd()

function readWebFile(path: string) {
  return readFileSync(resolve(WEB_ROOT, path), 'utf8')
}

function publicFileExists(href: string) {
  return existsSync(resolve(WEB_ROOT, `public${href}`))
}

function readMetaContent(html: string, attribute: string, name: string) {
  const match = new RegExp(
    `<meta[^>]*${attribute}="${name}"[^>]*content="([^"]*)"`,
  ).exec(html)

  return match?.[1]
}

describe('index.html', () => {
  const html = readWebFile('index.html')

  test('links icons and a manifest that exist in public', () => {
    const hrefs = [...html.matchAll(/<link[^>]*href="(\/[^"]+)"/g)].flatMap(
      (match) => match.slice(1),
    )

    expect(hrefs).toEqual(
      expect.arrayContaining([
        '/favicon.svg',
        '/favicon-16.svg',
        '/apple-touch-icon.png',
        '/manifest.webmanifest',
      ]),
    )

    for (const href of hrefs) {
      expect(publicFileExists(href), href).toBe(true)
    }
  })

  test('describes the app in English for crawlers and messengers', () => {
    expect(readMetaContent(html, 'name', 'description')).toMatch(
      /^Atrium is one workspace/,
    )
    expect(readMetaContent(html, 'property', 'og:title')).toBe('Atrium')
    expect(readMetaContent(html, 'property', 'og:description')).toBeTruthy()
    expect(readMetaContent(html, 'property', 'og:type')).toBe('website')
    expect(readMetaContent(html, 'property', 'og:image')).toBe('/og-image.png')
    expect(readMetaContent(html, 'name', 'twitter:card')).toBe('summary_large_image')
    expect(publicFileExists('/og-image.png')).toBe(true)
  })

  test('leaves the title of the tab to the routes', () => {
    expect(html).not.toMatch(/<title>/)
  })

  test('colors the browser bar for both color schemes', () => {
    expect(html).toMatch(
      /content="#e8e8e5"\s+media="\(prefers-color-scheme: light\)"/,
    )
    expect(html).toMatch(
      /content="#000000"\s+media="\(prefers-color-scheme: dark\)"/,
    )
  })
})

describe('manifest.webmanifest', () => {
  const manifest: { icons: { src: string; sizes: string }[] } = JSON.parse(
    readWebFile('public/manifest.webmanifest'),
  )

  test('lists the 192 and 512 icons that exist in public', () => {
    expect(manifest.icons.map((icon) => icon.sizes)).toEqual(['192x192', '512x512'])

    for (const icon of manifest.icons) {
      expect(publicFileExists(icon.src), icon.src).toBe(true)
    }
  })
})
