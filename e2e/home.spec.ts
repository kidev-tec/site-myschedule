import { test, expect } from '@playwright/test'

test.describe('AGENVA site', () => {
  test('home renderiza', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/AGENVA/i)
    await expect(page.locator('h1').first()).toBeVisible()
  })

  test('segmentos: 5 slides com setas, sem bolinhas (fase comercial 1)', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('section[aria-labelledby="segmentos-title"]')
    await expect(section).toBeVisible()
    await expect(section.locator('[aria-roledescription="slide"]')).toHaveCount(5)
    await expect(section.getByRole('button', { name: 'Segmento anterior' })).toBeVisible()
    await expect(section.getByRole('button', { name: 'Próximo segmento' })).toBeVisible()
    await expect(section.locator('[role="tablist"]')).toHaveCount(0)
  })

  test('setas alternam slide', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('section[aria-labelledby="segmentos-title"]')
    const slides = section.locator('[aria-roledescription="slide"]')
    // retenta o clique até a hidratação ligar o handler
    await expect(async () => {
      await section.getByRole('button', { name: 'Próximo segmento' }).click()
      await expect(slides.nth(1)).not.toHaveAttribute('aria-hidden', 'true', { timeout: 500 })
    }).toPass({ timeout: 10_000 })
    await section.getByRole('button', { name: 'Segmento anterior' }).click()
    await expect(slides.nth(0)).not.toHaveAttribute('aria-hidden', 'true')
    await section.getByRole('button', { name: 'Segmento anterior' }).click()
    await expect(slides.nth(4)).not.toHaveAttribute('aria-hidden', 'true')
  })

  test('arrastar troca o slide', async ({ page }) => {
    await page.goto('/')
    const section = page.locator('section[aria-labelledby="segmentos-title"]')
    const slides = section.locator('[aria-roledescription="slide"]')
    const viewport = section.locator('.overflow-hidden').first()
    await viewport.scrollIntoViewIfNeeded()
    const box = (await viewport.boundingBox())!
    const y = box.y + box.height / 2
    await expect(async () => {
      await page.mouse.move(box.x + box.width * 0.7, y)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * 0.3, y + 4, { steps: 8 })
      await page.mouse.up()
      await expect(slides.nth(1)).not.toHaveAttribute('aria-hidden', 'true', { timeout: 500 })
    }).toPass({ timeout: 10_000 })
  })

  test('seo meta e jsonld', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('meta[name="description"]')).toHaveCount(1)
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1)
  })

  test('termos renderiza', async ({ page }) => {
    await page.goto('/termos')
    await expect(page.locator('h1')).toBeVisible()
  })

  test('privacidade renderiza', async ({ page }) => {
    await page.goto('/privacidade')
    await expect(page.locator('h1')).toBeVisible()
  })
})
