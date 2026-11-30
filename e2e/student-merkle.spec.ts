import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('Merkle comparison shows boundary and interior evidence and identifies the standard', async ({ page }) => {
  await page.goto('.')
  const comparison = page.locator('#compare')
  const absence = comparison.getByRole('row', { name: /^Non-membership proof/ })
  await expect(absence).toContainText('46 bytes (1 path + 1 entry)')
  await expect(comparison.getByText('All four proofs verified')).toBeVisible()

  await page.getByRole('textbox', { name: 'Add an element' }).fill('cert:SN-0xFFFF')
  await page.getByRole('button', { name: 'Add to the set' }).click()
  await expect(absence).toContainText('2 paths + 2 entries')
  await expect(comparison.getByText('All four proofs verified')).toBeVisible()

  await comparison.getByText('Reading the crossover honestly', { exact: true }).click()
  await expect(comparison.getByText(/separate teaching construction/)).toBeVisible()
  await expect(comparison.locator('a[href*="rfc9162"]')).toBeVisible()
  const { violations } = await new AxeBuilder({ page }).include('#compare')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(violations).toEqual([])
})
