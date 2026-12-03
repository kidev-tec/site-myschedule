import { test, expect } from '@playwright/test'

test('login preserva metadados e alterna senha sem submeter', async ({ page }) => {
  await page.goto('/admin/login')
  await expect(page.getByRole('heading', { name: 'Painel AGENVA' })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
  await expect(page.getByRole('img', { name: 'AGENVA', exact: true })).toBeVisible()
  const password = page.getByLabel('Senha', { exact: true })
  await password.fill('senha-apenas-de-teste')
  await expect(password).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Mostrar senha', exact: true }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(page.getByRole('button', { name: 'Esconder senha', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Esconder senha', exact: true }).click()
  await expect(password).toHaveAttribute('type', 'password')
  await expect(page).toHaveURL(/\/admin\/login$/)
})
