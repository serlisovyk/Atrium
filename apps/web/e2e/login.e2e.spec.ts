import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'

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
  await expect(page.getByRole('heading', { level: 1, name: 'Log in' })).toBeVisible()

  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Log in' }).click()

  await expect(page).toHaveURL('/')
  await expect(
    page.getByRole('heading', { level: 1, name: 'Create your workspace' }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name })).toBeVisible()

  await page.reload()

  await expect(page).toHaveURL('/')
  await expect(page.getByRole('button', { name })).toBeVisible()

  await page.getByRole('button', { name }).click()
  await page.getByRole('menuitem', { name: 'Log out' }).click()

  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('heading', { level: 1, name: 'Log in' })).toBeVisible()

  await page.goto('/')

  await expect(page).toHaveURL(/\/login\?redirect=/)
})
