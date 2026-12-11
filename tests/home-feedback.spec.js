import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const section = (page) => page.locator('.home-feedback')
const feedback = (page) => page.evaluate(() => (JSON.parse(localStorage.getItem('maramia.analytics.v1'))?.events ?? []).filter(({ type }) => type === 'customer_feedback'))
const metric = (page, name) => page.locator(`[data-metric="${name}"] dd`).first()

async function open(page, language = 'en') {
  await page.addInitScript((language) => localStorage.setItem('maramia.language', JSON.stringify(language)), language)
  await page.goto('/#guest-ratings')
  await expect(section(page)).toBeInViewport()
}

test('homepage feedback precedes footer and contributes one response to existing analytics and CSV', async ({ page }) => {
  await open(page)
  expect(await page.locator('main > section').last().getAttribute('id')).toBe('guest-ratings')
  expect(await section(page).evaluate((node) => Boolean(node.compareDocumentPosition(document.querySelector('footer')) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true)
  await expect(section(page)).toContainText('saved only in this browser')
  const submit = section(page).getByRole('button', { name: 'Submit Feedback' })
  await submit.click()
  await expect(section(page).getByRole('alert')).toContainText('Choose at least one rating')
  await section(page).locator('fieldset[name=overall]').getByRole('radio', { name: '4', exact: true }).check()
  await submit.dblclick()
  await expect(section(page).getByRole('status')).toContainText('anonymous ratings were saved')
  await expect(submit).toBeDisabled()
  expect((await feedback(page)).map(({ ratings }) => ratings)).toEqual([{ overall: 4 }])
  await page.reload()
  await expect(section(page).getByRole('radio', { name: '4', exact: true }).first()).not.toBeChecked()
  expect(await feedback(page)).toHaveLength(1)
  await page.goto('/marketing')
  await expect(metric(page, 'feedbackResponses')).toHaveText('1')
  await expect(metric(page, 'feedback-overall')).toHaveText('4 / 5')
  await expect(metric(page, 'feedback-food')).toHaveText('—')
  await expect(metric(page, 'feedback-nps')).toHaveText('—')
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export Aggregate CSV' }).click()
  const file = await downloading
  const csv = await readFile(await file.path(), 'utf8')
  expect(csv).toContain('"overall","1","4"')
})

test('optional details include recommendation zero and share metrics with full feedback page', async ({ page }) => {
  await open(page)
  await section(page).locator('summary').click()
  await section(page).locator('fieldset[name=food]').getByRole('radio', { name: '5', exact: true }).check()
  await section(page).locator('fieldset[name=food]').getByRole('button', { name: 'Skip this question' }).click()
  await section(page).locator('fieldset[name=recommendation]').getByRole('radio', { name: '0', exact: true }).check()
  await section(page).getByRole('button', { name: 'Submit Feedback' }).click()
  await expect(section(page).getByRole('status')).toBeVisible()
  expect((await feedback(page)).map(({ ratings }) => ratings)).toEqual([{ recommendation: 0 }])
  await section(page).getByRole('link', { name: 'Open the Full Feedback Form' }).click()
  await expect(page).toHaveURL(/\/feedback$/)
  await page.locator('fieldset[name=overall]').getByRole('radio', { name: '2', exact: true }).check()
  await page.getByRole('button', { name: 'Submit Feedback' }).click()
  await expect(page.getByRole('main').getByRole('status')).toBeVisible()
  await page.goto('/marketing')
  await expect(metric(page, 'feedbackResponses')).toHaveText('2')
  await expect(metric(page, 'feedback-overall')).toHaveText('2 / 5')
  await expect(metric(page, 'feedback-recommendation')).toHaveText('0 / 10')
  await expect(metric(page, 'feedback-nps')).toHaveText('-100')
})

test('failed local save remains retryable and records no feedback', async ({ page }) => {
  await open(page)
  await page.evaluate(() => {
    const original = Storage.prototype.setItem
    Storage.prototype.setItem = function (key, value) {
      if (key === 'maramia.analytics.v1') throw new DOMException('Storage full', 'QuotaExceededError')
      return original.call(this, key, value)
    }
    window.restoreFeedbackStorage = () => { Storage.prototype.setItem = original }
  })
  await section(page).getByRole('radio', { name: '5', exact: true }).check()
  const submit = section(page).getByRole('button', { name: 'Submit Feedback' })
  await submit.click()
  await expect(section(page).getByRole('alert')).toContainText('could not save')
  await expect(submit).toBeEnabled()
  expect(await feedback(page)).toHaveLength(0)
  await page.evaluate(() => window.restoreFeedbackStorage())
  await submit.click()
  await expect(section(page).getByRole('status')).toBeVisible()
  expect(await feedback(page)).toHaveLength(1)
})

test('Arabic and English feedback supports keyboard selection and narrow screens', async ({ page }) => {
  await open(page, 'ar')
  await expect(section(page).getByRole('heading', { level: 2 })).toHaveText('رأيكم جزء من حكايتنا')
  const first = section(page).locator('fieldset[name=overall] input').first()
  await first.focus()
  await page.keyboard.press('Space')
  await expect(first).toBeChecked()
  for (const language of ['ar', 'en']) {
    if (language === 'en') await page.getByRole('banner').getByRole('button', { name: 'Switch to English' }).click()
    await expect(page.locator('html')).toHaveAttribute('dir', language === 'ar' ? 'rtl' : 'ltr')
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await section(page).scrollIntoViewIfNeeded()
      await section(page).locator('details').evaluate((node) => { node.open = true })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      const radios = section(page).locator('fieldset[name=overall] input')
      for (const radio of await radios.all()) {
        const box = await radio.boundingBox()
        expect(box.width).toBeGreaterThanOrEqual(44)
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
      }
    }
  }
  await expect(first).toBeChecked()
})
