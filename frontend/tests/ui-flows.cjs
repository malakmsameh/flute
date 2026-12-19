const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')

const projectRoot = path.resolve(__dirname, '../..')
const distRoot = path.join(projectRoot, 'frontend', 'dist')

async function main() {
  const browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  let role = null
  let instructorRegistrationRequested = false
  let instructorReviewRequested = false
  let instructorReviewed = false
  let savedStudentPreferences = {
    categories: [{ id: 1, name: 'Piano', category_type: 'instrument' }],
    selected_category_ids: [],
    learning_level: null,
  }
  let savedPreferenceUpdate = null
  const catalogRequests = []
  const landingCourses = [
    { id: 4, title: 'Piano foundations', description: 'Learn the basics one lesson at a time.', level: 'beginner', price: 0, currency: 'JOD', category: { name_en: 'Piano' }, instructor: { name: 'Maya Haddad' } },
    { id: 5, title: 'Guitar essentials', description: 'Build a steady rhythm and learn your first chords.', level: 'intermediate', price: 24, currency: 'JOD', category: { name_en: 'Guitar' }, instructor: { name: 'Omar Saleh' } },
    { id: 6, title: 'Rhythm and drums', description: 'Practice timing with clear guided exercises.', level: 'beginner', price: 18, currency: 'JOD', category: { name_en: 'Drums' }, instructor: { name: 'Sara Amin' } },
  ]
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (url.hostname !== 'wattar.test') return route.abort()

    if (!url.pathname.startsWith('/api/')) {
      const assetPath = url.pathname.startsWith('/assets/') ? url.pathname.slice(1) : 'index.html'
      return route.fulfill({ path: path.join(distRoot, assetPath) })
    }

    const json = (data, status = 200) => route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(data),
    })
    const pathname = url.pathname
    if (pathname === '/api/preferences/locale') return json({ authenticated: Boolean(role), locale: 'en' })
    if (pathname === '/api/v1/auth/student/login' && request.method() === 'POST') {
      role = 'student'
      return json({ success: true, data: { id: 7, name: 'Lina Nassar', role: 'student' } })
    }
    if (pathname === '/api/v1/auth/register' && request.method() === 'POST') {
      instructorRegistrationRequested = true
      return json({ success: true, data: {} }, 201)
    }
    if (pathname === '/api/v1/instructors/5' && request.method() === 'PATCH') {
      instructorReviewRequested = true
      instructorReviewed = true
      return json({ success: true, data: {} })
    }
    if (pathname === '/api/v1/session') {
      return role ? json({ success: true, data: { id: 1, name: 'Reviewer', role } }) : json({ message: 'Unauthenticated.' }, 401)
    }
    if (pathname === '/api/v1/student/preferences') {
      if (request.method() === 'PUT') {
        const body = request.postDataJSON()
        savedPreferenceUpdate = body
        savedStudentPreferences = { ...savedStudentPreferences, selected_category_ids: body.category_ids, learning_level: body.learning_level }
      }
      return json(savedStudentPreferences)
    }
    if (pathname === '/api/v1/categories') {
      return json({ success: true, data: [{ id: 1, name: 'Piano', category_type: 'instrument' }], last_page: 1 })
    }
    if (pathname === '/api/v1/courses/featured' || pathname === '/api/v1/courses/popular') {
      return json({ success: true, data: landingCourses })
    }
    if (pathname === '/api/v1/courses') {
      if (url.searchParams.has('public_only')) {
        catalogRequests.push({ level: url.searchParams.get('level'), categoryIds: url.searchParams.getAll('category_ids[]') })
      }
      return json({ success: true, data: landingCourses, current_page: 1, last_page: 1, total: landingCourses.length })
    }
    if (pathname === '/api/v1/instructors') {
      if (instructorReviewed) return json({ success: true, data: [], current_page: 1, last_page: 1, total: 0 })
      return json({ success: true, data: [{
        id: 5,
        name: 'Nadia Faris',
        email: 'nadia@example.com',
        phone: '+962791234567',
        qualifications: 'Classical piano teacher',
        experience_years: 8,
        courses_count: 0,
        certificate_available: true,
      }], current_page: 1, last_page: 1, total: 1 })
    }
    if (pathname.endsWith('/certificate')) {
      return route.fulfill({ status: 200, contentType: 'application/pdf', body: '%PDF-1.4 demo' })
    }
    if (pathname === '/api/v1/courses' && url.searchParams.has('status')) {
      return json({ success: true, data: [], current_page: 1, last_page: 1, total: 0 })
    }
    return json({ success: true, data: [] })
  })

  try {
    await page.goto('http://wattar.test/')
    await page.locator('.landing-course-card').first().waitFor()
    assert.equal(await page.locator('.landing-course-card').count(), 6)
    await page.screenshot({ path: path.join(distRoot, 'landing-cards-desktop.png'), fullPage: true })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'The landing page cards should not widen the desktop page.')
    const exploreLink = page.locator('.public-hero-actions a.public-primary-button')
    assert.equal(await exploreLink.getAttribute('href'), '/login?returnTo=courses')
    assert.equal(await page.locator('.public-navigation a').count(), 3)
    await exploreLink.click()
    assert.equal(new URL(page.url()).pathname, '/login')
    await page.locator('input[name="email"]').fill('student@example.com')
    await page.locator('input[name="password"]').fill('Student@12345')
    assert.equal(await page.locator('a[href="/forgot-password"]').count(), 0)
    await page.locator('form button[type="submit"]').click()
    await page.locator('.onboarding-steps').waitFor()
    await page.locator('input[name="learning_level"][value="beginner"]').check()
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.locator('input[name="category_ids"]').check()
    await page.getByRole('button', { name: 'Save and finish' }).click()
    await page.locator('.catalog-page-frame').waitFor()
    await page.locator('.catalog-card').first().waitFor()
    assert.deepEqual(savedPreferenceUpdate, { category_ids: [1], learning_level: 'beginner' })
    assert.equal(new URL(page.url()).searchParams.get('level'), 'beginner')
    assert.deepEqual(new URL(page.url()).searchParams.getAll('category_ids[]'), ['1'])
    await page.waitForFunction(() => document.querySelector('.catalog-card'))
    assert(catalogRequests.some(({ level, categoryIds }) => level === 'beginner' && categoryIds.includes('1')), 'The catalog request should include the saved onboarding level and categories.')
    assert.equal(await page.locator('.student-course-rail').count(), 0)
    assert.equal(await page.locator('.catalog-price-fields').count(), 0)
    assert.equal(await page.locator('.catalog-filter-sidebar').count(), 1)
    const filterX = (await page.locator('.catalog-filter-sidebar').boundingBox()).x
    const resultsX = (await page.locator('.catalog-results').boundingBox()).x
    assert(filterX < resultsX, 'The course filter sidebar should be on the left.')
    await page.goto('http://wattar.test/courses')
    await page.locator('.catalog-card').first().waitFor()
    assert.equal(await page.locator('.catalog-filters select').first().inputValue(), 'beginner')
    assert.equal(await page.locator('.catalog-options input[type="checkbox"]').first().isChecked(), true)
    assert(catalogRequests.some(({ level, categoryIds }) => level === 'beginner' && categoryIds.includes('1')), 'Direct catalog visits should apply saved onboarding preferences to the filter controls and course request.')
    await page.setViewportSize({ width: 375, height: 812 })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'The catalog should fit a mobile viewport.')
    await page.goto('http://wattar.test/')
    await page.locator('.landing-course-card').first().waitFor()
    await page.screenshot({ path: path.join(distRoot, 'landing-cards-mobile.png'), fullPage: true })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'The landing page cards should fit a mobile viewport.')
    await page.goto('http://wattar.test/onboarding')
    await page.waitForURL('http://wattar.test/')
    await page.goto('http://wattar.test/onboarding?edit=1&from=profile')
    await page.locator('.onboarding-steps').waitFor()

    await page.goto('http://wattar.test/register/instructor')
    await page.locator('input[name="name"]').fill('Nadia Faris')
    await page.locator('input[name="email"]').fill('nadia@example.com')
    await page.locator('input[name="phone"]').fill('12345')
    await page.locator('input[name="qualifications"]').fill('Classical piano teacher')
    await page.locator('input[name="experience_years"]').fill('8')
    await page.locator('input[name="password"]').fill('Instructor@123')
    await page.locator('input[name="password_confirmation"]').fill('Instructor@123')
    await page.locator('input[name="certificate"]').setInputFiles({ name: 'certificate.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') })
    await page.locator('form button[type="submit"]').click()
    await page.locator('[role="alert"]').waitFor()
    assert.equal(instructorRegistrationRequested, false, 'An invalid phone must not submit the application.')

    role = 'admin'
    await page.goto('http://wattar.test/admin/approvals')
    await page.locator('.admin-instructor-application').waitFor()
    assert.equal(await page.locator('.admin-sidebar a[href="/admin/instructors"]').count(), 0)
    const approve = page.locator('.admin-instructor-actions .button-approve')
    assert.equal(await approve.isDisabled(), true)
    const certificateLink = page.locator('.admin-certificate-review a')
    const [certificateTab] = await Promise.all([
      page.context().waitForEvent('page'),
      certificateLink.click(),
    ])
    await certificateTab.waitForLoadState()
    await certificateTab.close()
    const reviewed = page.locator('.admin-certificate-check input')
    await reviewed.check()
    assert.equal(await approve.isDisabled(), false)
    await approve.click()
    await page.locator('.admin-instructor-application').waitFor({ state: 'detached' })
    assert.equal(instructorReviewRequested, true, 'Approval must call the existing review endpoint.')
    assert.deepEqual(errors, [])
    console.log('Landing, catalog, instructor validation, and admin approval flows passed.')
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
