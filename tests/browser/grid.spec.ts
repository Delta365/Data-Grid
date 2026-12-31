import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const rows = (page: Page) => page.locator('tbody .dg-row')
const cells = (page: Page, place: number) => rows(page).locator(`td:nth-child(${place})`)
const heading = (page: Page, name: string) => page.locator('thead').getByRole('button', { name })
const status = (page: Page) => page.getByTestId('visible-rows')
const area = (page: Page) => page.locator('.dg-scroll')

async function open(page: Page, size?: string) {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  if (size) await page.addInitScript((name) => localStorage.setItem('data-grid:deals-demo:size', name), size)
  await page.goto('/')
  await rows(page).first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  return problems
}

async function chooseSize(page: Page, name: string) {
  await page.getByRole('button', { name: 'Size' }).click()
  await page.getByRole('menuitemradio', { name }).click()
}

test.describe('looks like the design', () => {
  const design = {
    compact: { toolbar: 48, heading: 32, row: 28, status: 36 },
    standard: { toolbar: 56, heading: 40, row: 36, status: 48 },
    roomy: { toolbar: 56, heading: 40, row: 60, status: 48 },
  }
  for (const [size, expected] of Object.entries(design)) {
    test(`${size} has the measurements from Figma`, async ({ page }) => {
      await open(page, size)
      const found = await page.evaluate(() => {
        const height = (query: string) => document.querySelector(query)?.getBoundingClientRect().height
        return {
          toolbar: height('section[data-size] > div:first-child'),
          heading: height('thead tr'),
          row: height('tbody .dg-row'),
          status: height('section[data-size] > div:has([data-testid=visible-rows])'),
        }
      })
      expect(found).toEqual(expected)
    })
  }

  test('the long deal takes two lines in Roomy', async ({ page }) => {
    await open(page, 'roomy')
    expect((await rows(page).nth(2).boundingBox())?.height).toBe(80)
  })

  test('nothing is cut off that should fit', async ({ page }) => {
    await open(page, 'standard')
    const cut = await page
      .locator('[data-full-text]')
      .evaluateAll((all) => all.filter((one) => one.scrollWidth > one.clientWidth).map((one) => one.textContent))
    expect(cut.every((text) => (text ?? '').length > 24)).toBe(true)
  })
})

test.describe('sorting', () => {
  test('goes low to high, high to low, then back', async ({ page }) => {
    const problems = await open(page, 'standard')
    await heading(page, 'Amount').click()
    await expect(cells(page, 9).first()).toHaveText('\u2212$4,200')
    await expect(page.locator('th[data-column=amount]')).toHaveAttribute('aria-sort', 'ascending')
    await expect(page.getByText('Sorted by Amount, low to high').first()).toBeVisible()

    await heading(page, 'Amount').click()
    await expect(cells(page, 9).first()).toHaveText('$1,284,000')

    await heading(page, 'Amount').click()
    await expect(cells(page, 2).first()).toHaveText('DL-1042')
    await expect(page.locator('th[data-column=id]')).toHaveAttribute('aria-sort', 'ascending')
    expect(problems).toEqual([])
  })

  test('the headings stay under the pointer when the label appears', async ({ page }) => {
    await open(page, 'standard')
    const before = await heading(page, 'Amount').boundingBox()
    await heading(page, 'Amount').click()
    expect(await heading(page, 'Amount').boundingBox()).toEqual(before)
  })

  test('empty cells go last in both orders', async ({ page }) => {
    await open(page, 'standard')
    for (const _ of ['low to high', 'high to low']) {
      await heading(page, 'Amount').click()
      await area(page).evaluate((element) => element.scrollTo({ top: element.scrollHeight }))
      await expect(cells(page, 2).last()).toHaveText('DL-1047')
    }
  })

  test('the cross on the label goes back to the start', async ({ page }) => {
    await open(page, 'standard')
    await heading(page, 'Stage').click()
    await page.getByRole('button', { name: /Go back to the starting order/ }).click()
    await expect(cells(page, 2).first()).toHaveText('DL-1042')
  })

  test('works with only a keyboard', async ({ page }) => {
    await open(page, 'standard')
    await heading(page, 'Company').focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('th[data-column=company]')).toHaveAttribute('aria-sort', 'ascending')
  })
})

test.describe('sizes', () => {
  test('people can switch, and the grid remembers it', async ({ page }) => {
    await open(page)
    await chooseSize(page, 'Roomy')
    await expect(page.locator('section[data-size=roomy]')).toBeVisible()
    await page.reload()
    await expect(page.locator('section[data-size=roomy]')).toBeVisible()
  })

  test('the same deal stays at the top when the size changes', async ({ page }) => {
    await open(page, 'standard')
    await area(page).evaluate((element) => element.scrollTo({ top: 36 * 60 }))
    await expect(status(page)).toHaveText(/^Rows 61 /)
    for (const size of ['Roomy', 'Compact', 'Standard']) {
      await chooseSize(page, size)
      await expect(status(page)).toHaveText(/^Rows 61 /)
    }
  })
})

test.describe('lots of rows', () => {
  test('10,000 deals only draw the ones in view, and sort quickly', async ({ page }) => {
    const problems = await open(page, 'standard')
    await page.getByText('10,000', { exact: true }).click()
    await expect(status(page)).toHaveText(/of 10,000$/)
    expect(await rows(page).count()).toBeLessThan(60)

    await area(page).evaluate((element) => element.scrollTo({ top: element.scrollHeight }))
    await expect(status(page)).toHaveText(/to 10,000 of 10,000$/)

    const started = Date.now()
    await heading(page, 'Company').click()
    await expect(page.locator('th[data-column=company]')).toHaveAttribute('aria-sort', 'ascending')
    await expect(status(page)).toHaveText(/^Rows 1 /)
    expect(Date.now() - started).toBeLessThan(1500)
    expect(problems).toEqual([])
  })
})

test.describe('fits every screen', () => {
  for (const width of [320, 390, 640, 768, 1024, 1280, 1440, 1920, 2560]) {
    test(`${width} wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, 'standard')
      await heading(page, 'Deal').last().click()
      const found = await page.evaluate(() => {
        const box = document.querySelector('.dg-scroll')!
        const table = box.querySelector('table')!
        return {
          pageSpill: document.documentElement.scrollWidth - window.innerWidth,
          gap: box.clientWidth - table.getBoundingClientRect().width,
        }
      })
      expect(found.pageSpill).toBeLessThanOrEqual(0)
      // Never an empty strip on the right: the table fills the grid or slides.
      expect(found.gap).toBeLessThanOrEqual(0.5)
      await expect(page.getByRole('button', { name: 'Size' })).toBeInViewport({ ratio: 1 })
    })
  }

  for (const width of [390, 768, 1280]) {
    test(`the deal name stays when the table slides, ${width} wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await open(page, 'standard')
      await area(page).evaluate((element) => element.scrollTo({ left: element.scrollWidth }))
      await expect(page.getByText('Warehouse scanner rollout')).toBeInViewport({ ratio: 1 })
      await expect(page.locator('th[data-column=signed]')).toBeInViewport({ ratio: 1 })
    })
  }
})

test.describe('tick boxes', () => {
  test('tick one, a range with Shift, and all', async ({ page }) => {
    await open(page, 'standard')
    await page.getByRole('checkbox', { name: 'Select DL-1043' }).click()
    await expect(page.getByText('1 selected')).toBeVisible()
    await page.getByRole('checkbox', { name: 'Select DL-1047' }).click({ modifiers: ['Shift'] })
    await expect(page.getByText('5 selected')).toBeVisible()
    await page.getByRole('checkbox', { name: 'Select all deals' }).click()
    await expect(page.getByText('200 selected')).toBeVisible()
  })
})

test('long text shows in full when people point at it', async ({ page }) => {
  await open(page, 'standard')
  await page.getByText(/^Multi-site inventory/).hover()
  await expect(page.getByTestId('full-text')).toHaveText(/Rotterdam, Antwerp and Hamburg/)
  await page.getByText('CRM seats for field team').hover()
  await expect(page.getByTestId('full-text')).toHaveCount(0)
})

test.describe('accessibility', () => {
  for (const size of ['compact', 'standard', 'roomy']) {
    for (const colours of ['light', 'dark'] as const) {
      test(`${size}, ${colours}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme: colours })
        await open(page, size)
        await heading(page, 'Amount').click()
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(
          violations.map(
            (one) =>
              `${one.id}: ${one.nodes
                .map((node) => node.html.slice(0, 160))
                .slice(0, 3)
                .join(' | ')}`,
          ),
        ).toEqual([])
      })
    }
  }
})
