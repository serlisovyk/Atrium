import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { expectNoBlockingViolations } from './support/check-a11y'

test('a registered user signs in, stays signed in after a reload and logs out', async ({
  page,
  request,
}) => {
  const id = randomUUID()
  const name = 'Ada E2E'
  const email = `e2e-${id}@example.com`
  const password = `pw-${id}`

  const registered = await request.post('/api/v1/auth/register', {
    data: { name, email, password },
  })
  expect(registered.status()).toBe(201)

  await page.goto('/login')
  await expect(page.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()
  await expectNoBlockingViolations(page)

  await page.getByLabel('Електронна пошта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Увійти' }).click()

  await expect(page).toHaveURL('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Створіть простір' }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name })).toBeVisible()

  await page.reload()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('link', { name })).toBeVisible()

  await page.getByRole('link', { name }).click()

  await expect(page).toHaveURL('/account')

  await page.getByRole('link', { name: 'Безпека' }).click()
  await page.getByRole('button', { name: 'Вийти', exact: true }).click()

  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('heading', { level: 1, name: 'Вхід' })).toBeVisible()

  await page.goto('/')

  await expect(page).toHaveURL(/\/login\?redirect=/)
})
