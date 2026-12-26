import AxeBuilder from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'
import { loadPacks } from '../../scripts/load-packs.ts'

const packs = loadPacks().map((p) => p.pack)

/** Every test also fails on console errors and failed requests. */
const test = base.extend<{ noErrors: void }>({
  noErrors: [async ({ page }, use) => {
    const problems: string[] = []
    page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()) })
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('requestfailed', (r) => problems.push(r.url()))
    await use()
    expect(problems).toEqual([])
  }, { auto: true }],
})

const PAGES = ['#/', ...packs.flatMap(({ id }) => [`#/accent/${id}`, `#/accent/${id}?from=${id === 'rp' ? 'california' : 'rp'}`]), '#/accent/california?from=leeds', '#/nope']
const h1 = (page: Page) => page.getByRole('heading', { level: 1 })

test('choose an accent, then set a starting accent @smoke', async ({ page }) => {
  await page.goto('./')
  await expect(h1(page)).toHaveText(/Learn an accent/)
  await page.getByRole('link', { name: /Yorkshire \(Leeds\)/ }).click()
  await expect(h1(page)).toHaveText('Yorkshire (Leeds)')
  await expect(page).toHaveTitle(/Yorkshire/)
  await expect(page.getByRole('heading', { name: 'Start with these vowels' })).toBeVisible()
  await page.getByLabel(/My own accent/).selectOption('rp')
  await expect(page).toHaveURL(/from=rp/)
  await expect(page.getByRole('heading', { name: 'What to work on first' })).toBeVisible()
  await expect(page.locator('.vowels summary', { hasText: 'strut' })).toContainText('changes')
  await expect(page.locator('.vowels summary', { hasText: 'nurse' })).toContainText('same as yours')
  await expect(page.locator('.sentences mark').first()).toBeVisible()
})

test('starting accent chosen on the home page carries through', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel(/My own accent/).selectOption('california')
  await page.getByRole('link', { name: /^RP/ }).click()
  await expect(page.getByLabel(/My own accent/)).toHaveValue('california')
  await page.getByRole('link', { name: 'All accents' }).click()
  await expect(h1(page)).toHaveText(/Learn an accent/)
  await expect(page.getByLabel(/My own accent/)).toHaveValue('california')
})

test('every accent is listed, with RP first', async ({ page }) => {
  await page.goto('./')
  const names = page.locator('.accent-list strong')
  await expect(names.first()).toHaveText('RP')
  expect((await names.allTextContents()).sort()).toEqual(packs.map((p) => p.name).sort())
  await expect(page.getByLabel(/My own accent/).locator('option').nth(1)).toHaveText('RP')
})

test('the starting accents are grouped by region', async ({ page }) => {
  await page.goto('./')
  const groups = page.getByLabel(/My own accent/).locator('optgroup')
  expect(await groups.evaluateAll((all) => all.map((g) => (g as HTMLOptGroupElement).label))).toEqual(['Southern England', 'The Midlands', 'Northern England', 'Scotland and Wales', 'US', 'Australia'])
  await expect(groups.locator('option')).toHaveCount(packs.length)
  await page.goto('./#/accent/australia')
  await expect(h1(page)).toHaveText('Australian')
  await expect(groups).toHaveCount(5) // no empty group when the only accent in it is the one on the page
})

test('pages describe what is here, not what is planned', async ({ page }) => {
  for (const path of ['#/', '#/accent/leeds']) {
    await page.goto(`./${path}`)
    await expect(h1(page)).toBeVisible()
    await expect(page.locator('body')).not.toContainText(/coming soon|don't have audio|not yet/i)
  }
})

test('only accents that ask for it are labelled as drafts', async ({ page }) => {
  const labelled = packs.filter((p) => p.draftLabel)
  await page.goto('./')
  await expect(page.locator('.accent-list li', { hasText: 'Draft' }).locator('strong')).toHaveCount(labelled.length)
  for (const { name } of labelled) await expect(page.locator('.accent-list li', { hasText: name })).toContainText('Draft')
  await page.goto('./#/accent/valleys')
  await expect(page.locator('header .draft')).toHaveText('Draft')
  await page.goto('./#/accent/leeds')
  await expect(h1(page)).toHaveText('Yorkshire (Leeds)')
  await expect(page.locator('body')).not.toContainText(/draft/i)
})

test('vowel details open and explain the shift', async ({ page }) => {
  await page.goto('./#/accent/leeds?from=rp')
  await page.locator('.vowels summary', { hasText: 'strut' }).click()
  const row = page.locator('.vowels li', { hasText: 'strut' }).first()
  await expect(row.getByText('Mouth shape')).toBeVisible()
  await expect(row.getByText('It\'s the vowel in your word "foot".')).toBeVisible()
})

test('transcribes a pasted script and flags problems @smoke', async ({ page }) => {
  await page.goto('./#/accent/leeds')
  await page.getByRole('textbox').fill('Don’t go home, love.\nI read about Zxqvle.')
  await page.getByRole('button', { name: 'Show pronunciation' }).click()
  const result = page.getByRole('region', { name: 'Your lines with pronunciation' })
  await expect(result.getByText('hoːm')).toBeVisible()
  await expect(result.getByText('hohhm')).toBeVisible()
  await expect(result.locator('.guide')).toHaveCount(2)
  await expect(page.getByRole('status')).toContainText('Zxqvle')
  await expect(result.getByRole('listitem').filter({ hasText: 'read: can be said two ways' })).toBeVisible()
})

test('says so when the dictionary fails, and recovers', async ({ page }) => {
  await page.goto('./#/accent/rp')
  await page.evaluate(() => {
    const real = window.fetch
    window.fetch = () => Promise.reject(new Error('offline'))
    window.addEventListener('back-online', () => { window.fetch = real })
  })
  await page.getByRole('textbox').fill('Hello')
  await page.getByRole('button', { name: 'Show pronunciation' }).click()
  await expect(page.getByText(/The dictionary didn't load/)).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('back-online')))
  await page.getByRole('button', { name: 'Show pronunciation' }).click()
  await expect(page.getByText('hɛˈləʊ')).toBeVisible()
})

test('the vowel charts are explained, and their comparison can be turned off', async ({ page }) => {
  await page.goto('./#/accent/leeds')
  const toggle = page.getByRole('checkbox', { name: /Compare with my accent/ })
  const comparison = page.locator('.charts').locator('.was, .shift, .moved')
  await expect(page.locator('.charts .vowel').first()).toBeVisible()
  await expect(toggle).toHaveCount(0)
  const explanation = page.getByText('This is a side view of the mouth, facing left.')
  await expect(explanation).toBeVisible()
  await page.getByLabel(/My own accent/).selectOption('rp')
  await expect(toggle).toBeChecked()
  await expect(explanation).toBeVisible()
  await expect(comparison).not.toHaveCount(0)
  await toggle.uncheck()
  await expect(comparison).toHaveCount(0)
  await expect(page.locator('.charts .vowel', { hasText: 'strut' })).toHaveText('strut ʊ')
  await expect(page.getByRole('heading', { name: 'What to work on first' })).toBeVisible()
  await toggle.check()
  await expect(comparison).not.toHaveCount(0)
})

test('practice sentences say which words to listen for', async ({ page }) => {
  await page.goto('./#/accent/rp?from=liverpool')
  await expect(page.getByText('Pronunciations and sounds to listen for are as RP speakers say them. Highlighted words')).toBeVisible()
  const hint = page.locator('.sentences li .hint', { hasText: 'would' })
  await expect(hint).toHaveText('Listen for: the "u" /ʌ/ in butter, lovely and supper; the "uu" /ʊ/ in would; the "uh" /ə/ in some, butter, for and supper.')
  await page.getByLabel('Simple', { exact: true }).check()
  await expect(hint).toHaveText('Listen for: the "u" in butter, lovely and supper; the "uu" in would; the "uh" in some, butter, for and supper.')
  await page.getByLabel(/Phonetic/).check()
  await expect(hint).toHaveText('Listen for: the /ʌ/ in butter, lovely and supper; the /ʊ/ in would; the /ə/ in some, butter, for and supper.')
})

test('notation choice applies to the whole page', async ({ page }) => {
  await page.goto('./#/accent/leeds?from=rp')
  const first = page.locator('.shifts li').first()
  await expect(first).toContainText('əʊ → oː, say "ohh"')
  await page.getByLabel('Simple', { exact: true }).check()
  await expect(page.locator('article .ipa')).toHaveCount(0)
  await expect(first).toContainText('say "ohh"')
  await page.getByLabel(/Phonetic/).check()
  await expect(page.locator('article .simple')).toHaveCount(0)
  await expect(first).not.toContainText('say "')
})

test('later sections link back to the key and open it', async ({ page }) => {
  await page.goto('./#/accent/rp')
  const links = page.getByRole('button', { name: 'How to read the pronunciations' })
  await expect(links).toHaveCount(2)
  await links.last().click()
  await expect(page.locator('.key')).toHaveAttribute('open', '')
  await expect(page.locator('.key summary')).toBeFocused()
  await expect(page.locator('.key summary')).toBeInViewport()
})

test('simple guide key uses the clearest example word', async ({ page }) => {
  await page.goto('./#/accent/rp')
  await page.locator('.key summary').click()
  await expect(page.locator('.respell-key')).toContainText('aww as in thought')
  await expect(page.locator('.respell-key')).toContainText('ooer as in cure')
})

test('works with a keyboard alone', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard journey is for desktop')
  await page.goto('./')
  await expect(h1(page)).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/accent/)
  await page.getByRole('button', { name: 'Vowel sounds' }).press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('.vowels details').first()).toHaveAttribute('open', '')
})

for (const path of PAGES) {
  test(`quality: ${path}`, async ({ page }, info) => {
    await page.goto(`./${path}`)
    await expect(h1(page)).toBeVisible()
    if (path.includes('accent')) {
      await page.locator('.vowels summary').first().click()
      await page.locator('.key summary').click()
    }
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([])
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    await expect(page.getByRole('button', { name: /^Listen to/ })).toHaveCount(0) // no clips yet, so no broken players
    const file = `screenshots/${info.project.name}${path.replace(/[^a-z]+/g, '-')}.png`
    await page.screenshot({ path: file, fullPage: true })
    await info.attach('page', { path: file, contentType: 'image/png' })
  })
}

test('ships the notices its contents require @smoke', async ({ page, request }) => {
  await page.goto('./')
  const href = await page.getByRole('link', { name: 'licences' }).getAttribute('href')
  const notices = await (await request.get(new URL(href!, page.url()).href)).text()
  for (const owner of ['Carnegie Mellon University', 'Jose Llarena', 'Meta Platforms']) expect(notices).toContain(owner)
})

test('fetches the dictionary early, and shows progress on a slow connection', async ({ page }) => {
  let requests = 0
  let release = () => {}
  const held = new Promise<void>((resolve) => { release = resolve })
  await page.route('**/lexicon.txt', async (route) => { requests++; await held; await route.continue() })
  await page.goto('./#/accent/rp')
  await expect(h1(page)).toBeVisible()
  expect(requests).toBe(0)
  await page.getByRole('textbox').click()
  await page.waitForTimeout(300)
  expect(requests, 'a tap alone downloads nothing').toBe(0)
  await page.getByRole('textbox').fill('Hello')
  await expect.poll(() => requests).toBe(1)
  await page.getByRole('button', { name: 'Show pronunciation' }).click()
  await expect(page.getByRole('status')).toContainText('Loading the dictionary')
  await expect(page.locator('.spinner')).toBeVisible()
  const file = `screenshots/loading-${test.info().project.name}.png`
  await page.locator('.script-status').screenshot({ path: file })
  await test.info().attach('loading', { path: file, contentType: 'image/png' })
  release()
  await expect(page.getByText('hɛˈləʊ')).toBeVisible()
  await expect(page.locator('.spinner')).toHaveCount(0)
  expect(requests).toBe(1)
})
