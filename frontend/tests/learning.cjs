// Run after npm run build. Requires Playwright and installed Chrome.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const root = path.resolve(__dirname, '../..')
async function check(browser, mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 375, height: 812 }
      : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let completed = false
  let editing = false
  const lesson = {
    id: 1,
    title: 'First steps',
    content: 'Adult notes',
    group_notes: { kids: 'Tap C', teen: 'Loop the notes' },
    order: 1,
    content_type: 'video',
    practice_piano: true,
    youtube_id: '4__cIAvrWHw',
    piano_octave: 4,
    materials: [],
    status: 'published',
    preview: true,
  }
  await page.route('**/*', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const p = url.pathname
    if (url.hostname !== 'wattar.test') return route.abort()
    if (p.startsWith('/api/')) {
      if (p.endsWith('/progress')) completed = req.postDataJSON().is_completed
      const items = [
        { ...lesson, completed },
        { id: 2, title: 'Chords', order: 2, locked: true },
      ]
      const data = p.endsWith('/learning')
        ? {
            course: { title: 'Piano Foundations' },
            can_manage: editing,
            role: editing ? 'instructor' : 'student',
            has_access: editing,
            lessons: items,
            resume_id: 1,
            enrollment_id: 5,
            total_lessons: 2,
            completed_lessons: +completed,
            completion_percentage: completed ? 50 : 0,
          }
        : p.endsWith('/lessons')
          ? items
          : p.endsWith('/1')
            ? lesson
            : { locale: 'en' }
      return route.fulfill({ json: { data, last_page: 1 } })
    }
    const file = p.startsWith('/wattar/')
      ? p
      : 'frontend/dist' + (p.startsWith('/assets/') ? p : '/index.html')
    return route.fulfill({ path: path.join(root, file) })
  })
  await page.addInitScript(() => {
    window.voices = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      window.voices.push(this.frequency.value)
      this.addEventListener('ended', () =>
        window.voices.splice(window.voices.indexOf(this.frequency.value), 1),
      )
      return start.apply(this, args)
    }
  })
  async function fits() {
    await page.evaluate(() => document.fonts.ready)
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      page.url(),
    )
  }
  const base = 'http://wattar.test'
  await page.goto(base)
  // The assertions below use English accessible labels. Choose English for
  // this test after the page has a real origin; the app default remains Arabic.
  await page.evaluate(() => localStorage.setItem('watter.preferred-locale', 'en'))
  await page.reload()
  await page.locator('h1').first().waitFor()
  await fits()
  await page.goto(base + '/courses/1/learn')
  const key = page.locator('[data-note="60"]')
  await page
    .locator('iframe[src*="youtube-nocookie.com/embed/4__cIAvrWHw"]')
    .waitFor()
  assert.equal(await key.count(), 0)
  assert(await page.getByText('Pay for this course').isDisabled())
  await page.getByText('Adult notes').waitFor()
  await page.getByText('Kids · 5–12').click()
  await page.getByText('Tap C').waitFor()
  await page.getByText('Teen · 13–18').click()
  await page.goto(base + '/courses/1/learn')
  await page.getByText('Loop the notes').waitFor()
  await page.getByText('Adult · 19+').click()
  await page.getByText('Open piano').click()
  await key.waitFor()
  await key.scrollIntoViewIfNeeded()
  await fits()
  async function sound() {
    await page.waitForFunction(() => window.voices.length === 1)
    assert(
      Math.abs((await page.evaluate(() => window.voices[0])) - 261.63) < 0.1,
    )
    assert.equal(await page.locator('.ReactPiano__Key--active').count(), 1)
  }
  async function quiet() {
    await page.waitForFunction(() => window.voices.length === 0)
    assert.equal(await page.locator('.ReactPiano__Key--active').count(), 0)
  }
  await page.keyboard.down('a')
  await sound()
  await page.keyboard.up('a')
  await quiet()
  if (mobile) {
    const cdp = await page.context().newCDPSession(page)
    const box = await key.boundingBox()
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + box.width / 2, y: box.y + 3 }],
    })
    await sound()
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })
  } else {
    await key.hover()
    await page.mouse.down()
    await sound()
    await page.mouse.up()
  }
  await quiet()
  await page.getByLabel('Octave').selectOption('5')
  await page.locator('[data-note="72"]').first().waitFor()
  await page.getByText('Mark complete', { exact: false }).click()
  await page.getByText(/1 of 2 completed/).waitFor()
  await page.getByText('Chords').click()
  await page.getByText('Premium lesson', { exact: true }).waitFor()
  assert.equal(await page.locator('iframe').count(), 0)
  for (const instrument of ['guitar', 'drums']) {
    lesson.practice_instrument = instrument
    await page.goto(base + '/courses/1/learn')
    await page.getByText('Open ' + instrument).click()
    await fits()
    assert.equal(await page.locator('.keys').count(), 0)
    const guitar = instrument === 'guitar'
    if (guitar) {
      await page.getByLabel('Chord').selectOption('D')
      assert.equal(await page.locator('.strings button:disabled').count(), 2)
      await page.getByLabel('Technique').selectOption('Bend')
    }
    const input = guitar ? '1' : 'a'
    const button = page.locator('[data-sound="' + input + '"]')
    if (mobile) await button.tap()
    else await button.click()
    await page.waitForFunction(() => window.voices.length > 0)
    await page.waitForFunction(() => window.voices.length === 0)
    await page.keyboard.press(input)
    await page.waitForFunction(() => window.voices.length > 0)
    await page.getByText('Close ' + instrument).click()
    assert.equal(await button.count(), 0)
  }
  editing = true
  await page.goto(base + '/courses/1/lessons/edit?lesson=1')
  await page.getByText('Save lesson').waitFor()
  await fits()
  console.log(mobile ? 'Mobile' : 'Desktop', 'React passed', errors)
  assert.deepEqual(errors, [])
  await page.goto(base + '/wattar/explore.html')
  await fits()
  const search = page.locator('input[aria-label="Search courses"]').first()
  await search.fill('Guitar')
  await page.locator('[data-filter="Guitar"]').click()
  assert.deepEqual(
    await page.locator('.course:visible strong').allTextContents(),
    ['Acoustic Guitar Essentials'],
  )
  await page.goto(base + '/wattar/explore.html')
  await page.locator('a.course.Piano:visible').click()
  await page.getByText('Student reviews', { exact: true }).waitFor()
  await fits()
  console.log('Discovery and reviews', errors)
  await page.close()
}
;(async () => {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    for (const mobile of [false, true]) await check(browser, mobile)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
