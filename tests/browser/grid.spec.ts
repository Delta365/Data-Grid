import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const rows = (page: Page) => page.locator('tbody .dg-row')
const cells = (page: Page, place: number) => rows(page).locator(`td:nth-child(${place})`)
const heading = (page: Page, name: string) => page.locator('thead').getByRole('button', { name })
const status = (page: Page) => page.getByTestId('visible-rows')
const area = (page: Page) => page.locator('.dg-scroll')

type Choices = { size?: string; longTables?: string; rowsOnPage?: string }

async function open(page: Page, size?: string, more: Omit<Choices, 'size'> = {}) {
  const problems: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  await page.addInitScript(
    (saved) => {
      // Only the first time, so a reload finds what the test itself picked.
      if (sessionStorage.getItem('ready')) return
      sessionStorage.setItem('ready', 'yes')
      for (const [what, value] of saved) if (value) localStorage.setItem(`data-grid:deals-demo:${what}`, value)
    },
    [
      ['size', size],
      ['long-tables', more.longTables],
      ['rows-on-page', more.rowsOnPage],
    ] as const,
  )
  await page.goto('/')
  await rows(page).first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  return problems
}

const show = (page: Page, situation: string) => page.getByText(situation, { exact: true }).click()
const message = (page: Page) => page.getByTestId('message')
const oldRows = (page: Page) => page.getByTestId('refresh-message')
const next = (page: Page) => page.getByRole('button', { name: 'Next page' })
const previous = (page: Page) => page.getByRole('button', { name: 'Previous page' })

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

test.describe('pages', () => {
  const paged = { longTables: 'pages', rowsOnPage: '10' }

  test('people can switch to pages in the Size list, and it is remembered', async ({ page }) => {
    await open(page, 'standard')
    await expect(status(page)).toHaveText(/^Rows 1 to /)
    await chooseSize(page, 'Pages')
    await expect(status(page)).toHaveText('1 to 25 of 200')
    await page.reload()
    await expect(status(page)).toHaveText('1 to 25 of 200')
    await chooseSize(page, 'One long scroll')
    await expect(status(page)).toHaveText(/^Rows 1 to /)
  })

  test('the arrows go forward and back, and stop at both ends', async ({ page }) => {
    const problems = await open(page, 'standard', { longTables: 'pages', rowsOnPage: '100' })
    await expect(previous(page)).toHaveAttribute('aria-disabled', 'true')
    await area(page).evaluate((element) => element.scrollTo({ top: 900 }))
    await next(page).click()
    await expect(status(page)).toHaveText('101 to 200 of 200')
    // A new page starts at its first row.
    await expect.poll(() => area(page).evaluate((element) => element.scrollTop)).toBe(0)
    await expect(cells(page, 2).first()).toHaveText('DL-1142')
    await expect(next(page)).toHaveAttribute('aria-disabled', 'true')
    await next(page).click({ force: true })
    await expect(status(page)).toHaveText('101 to 200 of 200')
    await previous(page).click()
    await expect(status(page)).toHaveText('1 to 100 of 200')
    expect(problems).toEqual([])
  })

  test('the keyboard stays on the arrow at the last page', async ({ page }) => {
    await open(page, 'standard', { longTables: 'pages', rowsOnPage: '100' })
    await next(page).focus()
    await page.keyboard.press('Enter')
    await expect(status(page)).toHaveText('101 to 200 of 200')
    await expect(next(page)).toBeFocused()
  })

  test('another number of rows keeps people where they were', async ({ page }) => {
    await open(page, 'standard', paged)
    for (let turn = 0; turn < 3; turn += 1) await next(page).click()
    await expect(status(page)).toHaveText('31 to 40 of 200')
    await page.getByRole('button', { name: 'Rows on a page' }).click()
    await page.getByRole('menuitemradio', { name: '25' }).click()
    await expect(status(page)).toHaveText('26 to 50 of 200')
    await expect(page.getByText('DL-1072')).toBeInViewport()
    await page.reload()
    await expect(status(page)).toHaveText('1 to 25 of 200')
  })

  test('sorting goes back to page 1 and sorts every deal, not only one page', async ({ page }) => {
    await open(page, 'standard', paged)
    await next(page).click()
    await heading(page, 'Amount').click()
    await heading(page, 'Amount').click()
    await expect(status(page)).toHaveText('1 to 10 of 200')
    await expect(cells(page, 9).first()).toHaveText('$1,284,000')
  })

  test('the total and the box in the heading are about every deal', async ({ page }) => {
    await open(page, 'standard', paged)
    await expect(page.locator('[data-total=amount]')).toHaveText('$18,736,530.50')
    await page.getByRole('checkbox', { name: 'Select all deals' }).click()
    await expect(page.getByText('200 of 200 selected')).toBeVisible()
    await next(page).click()
    await expect(page.getByRole('checkbox', { name: 'Select DL-1052' })).toBeChecked()
  })

  test('the arrows do not move on a short last page', async ({ page }) => {
    await open(page, 'standard', paged)
    await show(page, 'Long names')
    await expect(status(page)).toHaveText('1 to 10 of 12')
    const before = await next(page).boundingBox()
    await next(page).click()
    await expect(status(page)).toHaveText('11 to 12 of 12')
    expect(await next(page).boundingBox()).toEqual(before)
  })

  test('a phone always scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 })
    await open(page, 'standard', paged)
    await expect(status(page)).toHaveText(/^Rows 1 to \d+ of 200$/)
    await expect(next(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Size' }).click()
    await expect(page.getByRole('menuitemradio', { name: 'Pages' })).toHaveCount(0)
  })
})

test.describe('when there are no rows', () => {
  test('loading shows grey bars in the real columns, and nothing jumps when the deals arrive', async ({ page }) => {
    const problems = await open(page, 'standard')
    const places = () =>
      page.evaluate(() =>
        ['thead', 'tfoot', '[data-testid=bottom-bar]', 'th[data-column=amount]'].map((part) => {
          const { x, y, width, height } = document.querySelector(part)!.getBoundingClientRect()
          return [x, y, width, height]
        }),
      )
    const ready = await places()
    await show(page, 'Loading')
    await expect(page.getByTestId('loading')).toBeVisible()
    await expect(page.locator('section[aria-busy=true]')).toBeVisible()
    await expect(page.getByTestId('bottom-bar')).toHaveText('Loading deals')
    expect(await places()).toEqual(ready)
    expect(problems).toEqual([])
  })

  test('no deals yet, then the first one', async ({ page }) => {
    await open(page, 'standard')
    await show(page, 'No deals')
    await expect(message(page)).toContainText('No deals yet')
    await expect(message(page)).toContainText('Add your first deal and it will show up here.')
    expect((await message(page).boundingBox())?.height).toBe(240)
    await page.getByRole('button', { name: 'Add deal' }).click()
    await expect(status(page)).toHaveText('Row 1 of 1')
    await expect(page.locator('tfoot')).toContainText(/^Total\$84,500$/)
  })

  test('did not load, then trying again works, also with only a keyboard', async ({ page }) => {
    const problems = await open(page, 'standard')
    await show(page, 'Did not load')
    await expect(message(page)).toContainText('The deals did not load')
    await page.getByRole('button', { name: 'Try again' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('loading')).toBeVisible()
    await expect(page.locator('section[data-size]')).toBeFocused()
    await expect(status(page)).toHaveText(/of 200$/, { timeout: 4000 })
    // The grid still works after going away and coming back.
    await page.getByText(/^Multi-site inventory/).hover()
    await expect(page.getByTestId('full-text')).toBeVisible()
    expect(problems).toEqual([])
  })

  test('ticks do not count deals that are gone', async ({ page }) => {
    await open(page, 'standard')
    await page.getByRole('checkbox', { name: 'Select DL-1043' }).click()
    await page.getByRole('checkbox', { name: 'Select DL-1044' }).click()
    await expect(page.getByText('2 selected')).toBeVisible()
    await show(page, 'Long names')
    await expect(page.getByText('1 selected')).toBeVisible()
  })
})

test.describe('when a refresh fails', () => {
  test('the deals stay where they are, and a message says they may be old', async ({ page }) => {
    const problems = await open(page, 'standard')
    const places = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('thead, tbody .dg-row')].slice(0, 8).map((part) => {
          const { x, y, width, height } = part.getBoundingClientRect()
          return [x, y, width, height]
        }),
      )
    const before = await places()
    await show(page, 'Did not refresh')
    await expect(oldRows(page)).toContainText('The deals did not refresh')
    await expect(oldRows(page)).toContainText('What you see may be old.')
    await expect(status(page)).toHaveText(/of 200$/)
    expect(await places()).toEqual(before)
    expect(problems).toEqual([])
  })

  test('trying again shows that it is busy, then the message goes, also with only a keyboard', async ({ page }) => {
    const problems = await open(page, 'standard')
    const spoken = page.locator('section[data-size] > p[aria-live]').last()
    await show(page, 'Did not refresh')
    await expect(spoken).toHaveText('The deals did not refresh. What you see may be old.')
    await page.getByRole('button', { name: 'Try again' }).focus()
    await page.keyboard.press('Enter')
    const busy = page.getByRole('button', { name: 'Trying…' })
    await expect(busy).toBeFocused()
    await expect(busy).toHaveAttribute('aria-disabled', 'true')
    await expect(spoken).toHaveText('Loading deals')
    await expect(oldRows(page)).toHaveCount(0, { timeout: 4000 })
    await expect(page.locator('section[data-size]')).toBeFocused()
    await expect(spoken).toHaveText('The deals are up to date')
    expect(problems).toEqual([])
  })

  for (const [size, height] of [
    ['compact', 36],
    ['standard', 48],
    ['roomy', 48],
  ] as const) {
    test(`one line on a wide screen and nothing cut off on a phone, ${size}`, async ({ page }) => {
      await open(page, size)
      await show(page, 'Did not refresh')
      expect((await oldRows(page).boundingBox())?.height).toBe(height)
      await page.setViewportSize({ width: 320, height: 700 })
      const spilling = await oldRows(page).evaluate((strip) => {
        const edge = strip.getBoundingClientRect()
        return [...strip.querySelectorAll('p, button')]
          .filter((part) => {
            const box = part.getBoundingClientRect()
            return box.right > edge.right - 8 || box.bottom > edge.bottom || part.scrollWidth > part.clientWidth
          })
          .map((part) => part.textContent)
      })
      expect(spilling).toEqual([])
      // Nothing moves when people try again.
      const boxes = () =>
        oldRows(page).evaluate((strip) =>
          [strip, strip.querySelector('button')!].map((part) => part.getBoundingClientRect().toJSON()),
        )
      const before = await boxes()
      await page.getByRole('button', { name: 'Try again' }).click()
      await expect(page.getByRole('button', { name: 'Trying…' })).toBeVisible()
      expect(await boxes()).toEqual(before)
    })
  }
})

test.describe('awkward deals', () => {
  for (const size of ['compact', 'standard', 'roomy']) {
    test(`everything stays inside its cell, ${size}`, async ({ page }) => {
      const problems = await open(page, size)
      await show(page, 'Long names')
      await expect(status(page)).toHaveText(/of 12$/)
      const spilling = await page.evaluate(() =>
        [...document.querySelectorAll('tbody .dg-row td, tfoot td')].flatMap((cell) => {
          const edge = cell.getBoundingClientRect()
          return [...cell.querySelectorAll('span:not(.sr-only):not(.sr-only *)')]
            .filter((part) => {
              const box = part.getBoundingClientRect()
              return box.width > 0 && (box.right > edge.right - 8 || box.left < edge.left + 8)
            })
            .map((part) => part.textContent)
        }),
      )
      expect(spilling).toEqual([])
      expect(problems).toEqual([])
    })
  }

  test('a number is never cut in the middle, and shows in full when people point at it', async ({ page }) => {
    await open(page, 'standard')
    await show(page, 'Long names')
    await page.getByText('$1.28B', { exact: true }).hover()
    await expect(page.getByTestId('full-text')).toHaveText('$1,284,000,000.55')
  })

  test('Roomy keeps the second line when the first one is empty', async ({ page }) => {
    await open(page, 'roomy')
    await show(page, 'Long names')
    await expect(rows(page).filter({ hasText: 'DL-2005' })).toContainText('No nameOnly a company, DL-2005')
    await expect(rows(page).filter({ hasText: 'DL-2007' })).toContainText('No contactinfo@brightwell.example')
  })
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

  for (const situation of ['Loading', 'No deals', 'Did not load', 'Did not refresh', 'Long names']) {
    for (const colours of ['light', 'dark'] as const) {
      test(`${situation}, with pages, ${colours}`, async ({ page }) => {
        // Pictures of a moment in between would look too pale, so the bars stand still.
        await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: colours })
        await open(page, 'standard', { longTables: 'pages' })
        await show(page, situation)
        const { violations } = await new AxeBuilder({ page }).analyze()
        expect(
          violations.map((one) => `${one.id}: ${one.nodes.map((node) => node.html.slice(0, 160)).join(' | ')}`),
        ).toEqual([])
      })
    }
  }
})
