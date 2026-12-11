import { expect, test } from '@playwright/test'
import type { Browser, Page } from '@playwright/test'
import { BOARD_NAMES, seedBoard } from './support/seed-board'

const DRAG_STEPS = 12
const COLD_START_TIMEOUT = 90_000

// The first visit to a cold Vite dev server may reload the page once it has optimized a dependency
// of a lazy route, which aborts a navigation in flight: the navigation is retried until it holds.
async function goto(page: Page, path: string) {
  await expect(async () => {
    await page.goto(path)
  }).toPass({ timeout: COLD_START_TIMEOUT })
}

async function signInAndOpen(
  browser: Browser,
  credentials: { email: string; password: string },
  boardPath: string,
): Promise<Page> {
  const context = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    locale: 'uk-UA',
  })
  const page = await context.newPage()

  await goto(page, '/login')
  await page.getByLabel('Електронна пошта').fill(credentials.email)
  await page.getByLabel('Пароль', { exact: true }).fill(credentials.password)
  await page.getByRole('button', { name: 'Увійти' }).click()

  await expect(page).toHaveURL(/\/workspaces\/[^/]+$/, {
    timeout: COLD_START_TIMEOUT,
  })

  await goto(page, boardPath)

  return page
}

function column(page: Page, name: string) {
  return page.getByRole('region', { name, exact: true })
}

test('a card moved by one member lands in the new column of another member without a reload', async ({
  playwright,
  browser,
}) => {
  test.setTimeout(COLD_START_TIMEOUT)

  const { boardPath, owner, member } = await seedBoard(playwright.request)
  const { task, from, to } = BOARD_NAMES

  const ownerPage = await signInAndOpen(browser, owner, boardPath)
  const memberPage = await signInAndOpen(browser, member, boardPath)

  await expect(
    column(memberPage, from).getByRole('link', { name: task }),
  ).toBeVisible()

  // The member's socket has joined the project room once the owner sees them there: an event
  // sent earlier would be lost.
  await expect(
    ownerPage.getByRole('group', { name: `Зараз у проєкті: ${BOARD_NAMES.member}` }),
  ).toBeVisible()

  const card = column(ownerPage, from).getByRole('link', { name: task })
  const target = column(ownerPage, to)

  const cardBox = await card.boundingBox()
  const targetBox = await target.boundingBox()

  if (!cardBox || !targetBox) {
    throw new Error('the card or the target column is not laid out')
  }

  await ownerPage.mouse.move(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height / 2,
  )
  await ownerPage.mouse.down()
  await ownerPage.mouse.move(
    targetBox.x + targetBox.width / 2,
    targetBox.y + targetBox.height / 2,
    { steps: DRAG_STEPS },
  )
  await ownerPage.mouse.up()

  await expect(column(ownerPage, to).getByRole('link', { name: task })).toBeVisible()
  await expect(
    column(memberPage, to).getByRole('link', { name: task }),
  ).toBeVisible()
  await expect(
    column(memberPage, from).getByRole('link', { name: task }),
  ).toBeHidden()

  await ownerPage.reload()

  await expect(column(ownerPage, to).getByRole('link', { name: task })).toBeVisible()
  await expect(
    column(ownerPage, from).getByRole('link', { name: task }),
  ).toBeHidden()

  await Promise.all([ownerPage.context().close(), memberPage.context().close()])
})
