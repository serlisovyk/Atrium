import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function register(page: Page, name: string, email: string, password: string) {
  await page.getByLabel("Ім'я").fill(name)
  await page.getByLabel('Електронна пошта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Зареєструватися' }).click()
}

test('an owner invites by a link and a new person joins the workspace through it', async ({
  page,
  browser,
}) => {
  const id = randomUUID()
  const password = `pw-${id}`
  const ownerName = 'Ada E2E'
  const guestName = 'Grace E2E'
  const workspaceName = `Lab ${id.slice(0, 8)}`

  await page.goto('/register')
  await register(page, ownerName, `owner-${id}@example.com`, password)

  await expect(
    page.getByRole('heading', { level: 1, name: 'Створіть простір' }),
  ).toBeVisible()

  await page.getByLabel('Назва').fill(workspaceName)
  await page.getByRole('button', { name: 'Створити' }).click()

  await expect(page).toHaveURL(/\/workspaces\/[^/]+$/)
  await expect(
    page.getByRole('heading', { level: 2, name: workspaceName }),
  ).toBeVisible()

  await page.getByRole('button', { name: 'Запросити' }).click()

  const dialog = page.getByRole('dialog')

  await dialog.getByRole('button', { name: 'Створити' }).click()

  const link = await dialog.getByLabel('Посилання').inputValue()

  expect(link).toContain('/invite/')

  const guestContext = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    locale: 'uk-UA',
  })
  const guestPage = await guestContext.newPage()

  await guestPage.goto(link)

  await expect(
    guestPage.getByRole('heading', { level: 1, name: 'Запрошення до простору' }),
  ).toBeVisible()
  await expect(guestPage.getByText(workspaceName)).toBeVisible()
  await expect(guestPage.getByText('Ваша роль: Учасник')).toBeVisible()

  await guestPage.getByRole('link', { name: 'Зареєструватися' }).click()
  await register(guestPage, guestName, `guest-${id}@example.com`, password)

  await expect(guestPage).toHaveURL(/\/invite\//)

  await guestPage.getByRole('button', { name: 'Приєднатися' }).click()

  await expect(guestPage).toHaveURL(/\/workspaces\/[^/]+$/)
  await expect(
    guestPage.getByRole('heading', { level: 2, name: workspaceName }),
  ).toBeVisible()
  await expect(guestPage.getByText('Ваша роль')).toContainText('Учасник')

  await guestContext.close()
})
