import { expect, test, type Page } from '@playwright/test'
import { openApp, startCareerIfNeeded } from './helpers.ts'

// GamHub Jobs in WorkSim, used as a player would: a Gambian employer registers
// a company and posts a job paid in dalasis; it appears on the board and is
// found by country and currency; everything is still there after a reload; a
// talent profile is published; a CV and a cover letter for the job are made
// and downloaded as PDFs; the job is unpublished and deleted.

const app = (page: Page) => page.getByTestId('gamhub-app')
const nav = (page: Page, name: string) =>
  app(page).getByRole('navigation', { name: 'GamHub Jobs' }).getByRole('button', { name })
const saved = (page: Page) =>
  expect(app(page).getByTestId('gamhub-save')).toHaveText('All changes saved')

async function openGamhub(page: Page) {
  await openApp(page, 'GamHub Jobs')
  await expect(app(page)).toBeVisible({ timeout: 30_000 })
}

test('GamHub Jobs: company, job, board, profile, CV and cover letter', async ({
  page,
}) => {
  test.setTimeout(240_000)
  await page.goto('/')
  await startCareerIfNeeded(page, 'Awa')
  await openGamhub(page)

  // GamHub Jobs' own listings are on the board, read-only.
  const board = app(page).getByTestId('gamhub-jobs-board')
  await expect(board.getByTestId('gamhub-job-card').first()).toBeVisible()
  await expect(board).toContainText('GamHub Jobs listing')

  // ---- Employer Portal: a company in The Gambia ----
  await nav(page, 'Employer Portal').click()
  await app(page).getByRole('button', { name: '+ Register a company' }).click()
  const companyForm = app(page).getByTestId('company-editor')
  await companyForm.getByLabel('Company Name').fill('Kairaba Fresh Foods')
  await companyForm.getByLabel('Industry').selectOption('Retail & FMCG')
  await companyForm.getByRole('combobox', { name: /^Country/ }).selectOption('GM')
  // The Gambia's first-level divisions are its regions.
  await companyForm
    .getByRole('combobox', { name: 'Region', exact: true })
    .fill('Kanifing')
  await companyForm.getByLabel('City or town').fill('Serrekunda')
  await companyForm.getByLabel('Company Email').fill('hr@kairabafresh.gm')
  await companyForm
    .getByLabel('Company Description')
    .fill('A family grocer serving Serrekunda since 2010.')
  await companyForm.getByRole('button', { name: 'Publish' }).click()
  await saved(page)
  await companyForm.getByRole('button', { name: '← Back to the Employer Portal' }).click()

  // ---- A job, paid in dalasis ----
  await app(page).getByRole('button', { name: 'Post a job', exact: true }).first().click()
  const jobForm = app(page).getByTestId('job-editor')
  await jobForm.getByLabel('Job Title').fill('Store Supervisor')
  await jobForm.getByLabel('Category').selectOption('Operations')
  await expect(jobForm.getByTestId('publish-needs')).toContainText('job description')
  await jobForm
    .getByLabel('Job Description')
    .fill(
      'Lead the shop floor team at our Serrekunda store: rotas, stock checks, opening and closing, and great service for every customer.',
    )
  await jobForm.getByRole('button', { name: 'Amount or range' }).click()
  await expect(jobForm.getByLabel('Currency')).toHaveValue('GMD')
  await jobForm.getByRole('textbox', { name: 'From', exact: true }).fill('15000')
  await jobForm.getByRole('textbox', { name: /^To\s*\(optional\)/ }).fill('20000')
  await jobForm.getByRole('button', { name: 'Publish' }).click()
  await saved(page)
  await expect(jobForm.getByRole('list').first()).toContainText(
    'GMD 15,000 – 20,000 / month',
  )
  await jobForm.getByRole('button', { name: '← Back to the Employer Portal' }).click()
  await expect(app(page).getByTestId('employer-job')).toContainText('Published')

  // ---- On the board, found by country and currency ----
  await nav(page, 'Job Search').click()
  const filters = app(page).getByRole('complementary', { name: 'Job filters' })
  await filters.getByLabel('Country').selectOption('GM')
  await filters.getByLabel('Salary currency').selectOption('GMD')
  const card = board
    .getByTestId('gamhub-job-card')
    .filter({ hasText: 'Store Supervisor' })
  await expect(card).toContainText('GMD 15,000 – 20,000 / month')
  await expect(card).toContainText('Posted in WorkSim')
  await filters.getByLabel('Salary currency').selectOption('USD')
  await expect(card).toHaveCount(0)
  await filters.getByRole('button', { name: 'Clear filters' }).click()

  // ---- Kept after a reload ----
  await page.reload()
  await expect(page.getByTestId('desktop')).toBeVisible({ timeout: 30_000 })
  await openGamhub(page)
  await nav(page, 'Employer Portal').click()
  await expect(app(page).getByTestId('employer-company')).toContainText(
    'Kairaba Fresh Foods',
  )
  await expect(app(page).getByTestId('employer-job')).toContainText('Store Supervisor')

  // ---- Talent profile ----
  await nav(page, 'My Profile').click()
  await app(page).getByRole('button', { name: 'Create my profile' }).click()
  const profile = app(page).getByTestId('profile-editor')
  await profile.getByLabel('Professional Title').fill('Retail Supervisor')
  await profile.getByLabel('Profession Category').selectOption('Sales')
  await profile.getByRole('button', { name: 'Available Now' }).click()
  await profile
    .getByLabel('Professional Summary')
    .fill(
      'Retail supervisor with four years running busy shop floors in the Kanifing area, from stock to service.',
    )
  await profile.getByLabel('Contact Email').fill('awa@example.gm')
  await profile.getByLabel('Key Skills').fill('Stock control')
  await profile.getByLabel('Key Skills').press('Enter')
  await profile
    .getByRole('combobox', { name: /^Country/ })
    .first()
    .selectOption('GM')
  await profile.getByRole('button', { name: 'Publish' }).click()
  await saved(page)
  await expect(profile).toContainText('Published on the Talent Board')
  await nav(page, 'Talent Board').click()
  await expect(
    app(page).getByTestId('gamhub-talent-card').filter({ hasText: 'Retail Supervisor' }),
  ).toBeVisible()

  // ---- CV from the profile, downloaded as a PDF ----
  await nav(page, 'CV Builder').click()
  await app(page).getByRole('button', { name: '+ New CV from my profile' }).click()
  const cv = app(page).getByTestId('cv-editor')
  await expect(cv.getByTestId('cv-paper')).toContainText('Retail Supervisor')
  await expect(cv.getByTestId('cv-paper')).toContainText('Stock control')
  await cv.getByRole('button', { name: /Layout/ }).click()
  await cv.getByLabel('Theme').selectOption('bold')
  await expect(cv.getByTestId('cv-paper')).toHaveAttribute('data-theme', 'bold')
  await saved(page)
  const cvDownload = page.waitForEvent('download')
  await cv.getByRole('button', { name: 'Download PDF' }).click()
  expect((await cvDownload).suggestedFilename()).toMatch(/\.pdf$/)
  await cv.getByRole('button', { name: '← My CVs' }).click()
  await expect(app(page).getByTestId('cv-item')).toHaveCount(1)

  // ---- A cover letter for the job ----
  await nav(page, 'Job Search').click()
  await board
    .getByTestId('gamhub-job-card')
    .filter({ hasText: 'Store Supervisor' })
    .getByRole('button', { name: 'Store Supervisor' })
    .click()
  const jobPage = app(page).getByTestId('gamhub-job-page')
  await expect(jobPage).toContainText('Kairaba Fresh Foods')
  await jobPage.getByRole('button', { name: 'Write a cover letter for this job' }).click()
  const letter = app(page).getByTestId('letter-editor')
  await expect(letter.getByLabel('Job Title')).toHaveValue('Store Supervisor')
  await letter.getByRole('button', { name: /Confident/ }).click()
  await letter.getByRole('button', { name: '✦ Write the whole letter' }).click()
  const paper = letter.getByTestId('letter-paper')
  await expect(paper).toContainText(
    'I am excited to apply for the role of Store Supervisor at Kairaba Fresh Foods',
  )
  await expect(paper).toContainText('impact your work has in Gambia')
  await saved(page)
  const letterDownload = page.waitForEvent('download')
  await letter.getByRole('button', { name: 'Download PDF' }).click()
  expect((await letterDownload).suggestedFilename()).toMatch(/Store Supervisor.*\.pdf$/)

  // ---- Unpublished, then deleted ----
  await nav(page, 'Employer Portal').click()
  const row = app(page).getByTestId('employer-job')
  await row.getByRole('button', { name: 'Unpublish' }).click()
  await expect(row).toContainText('Draft')
  await nav(page, 'Job Search').click()
  await expect(
    board.getByTestId('gamhub-job-card').filter({ hasText: 'Store Supervisor' }),
  ).toHaveCount(0)
  await nav(page, 'Employer Portal').click()
  await row.getByRole('button', { name: 'Delete' }).click()
  await row.getByRole('button', { name: 'Yes, delete' }).click()
  await expect(app(page).getByTestId('employer-job')).toHaveCount(0)
})
