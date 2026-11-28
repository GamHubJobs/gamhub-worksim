import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createId } from '../lib/ids'
import { WorkSimDatabase } from '../persistence/db'
import { getDocument } from '../persistence/documentsRepo'
import { DocumentSchema } from '../persistence/schemas'
import {
  buildBoards,
  filterCompanies,
  filterJobs,
  filterTalent,
  isClosed,
  mayApplyFrom,
  NO_JOB_FILTER,
  NO_TALENT_FILTER,
  page,
  PAGE_SIZE,
} from './board'
import {
  allCountries,
  dialCode,
  divisionName,
  internationalPhone,
  usualCurrency,
} from './countries'
import {
  cvFromTalent,
  cvLayout,
  cvProblems,
  headingOf,
  moveSection,
  toggleSection,
} from './cv'
import { describeRecruit } from './describe'
import { gamhubListings } from './gamhub/listings'
import {
  letterDate,
  letterFor,
  letterLayout,
  skillsForJob,
  writeAll,
  writeParagraph,
} from './letter'
import { allCurrencies, money, paysAtLeast, payText } from './money'
import { cvPdf, letterPdf, unprintable } from './pdf'
import { fitWithin, pictureProblem } from './picture'
import {
  createRecord,
  deleteCompany,
  deleteRecord,
  listRecords,
  saveRecord,
  titleOf,
} from './repo'
import {
  blank,
  CV_SECTIONS,
  JobSchema,
  RecruitContentSchema,
  TalentSchema,
  type Company,
  type Job,
} from './schema'

const TODAY = '2026-11-28'

let database: WorkSimDatabase
beforeEach(() => {
  database = new WorkSimDatabase(`test-${createId()}`)
})
afterEach(async () => {
  await database.delete()
})

function company(name: string, country: string, extra: Partial<Company> = {}) {
  const c = blank('company')
  return {
    ...c,
    data: {
      ...c.data,
      name,
      place: { ...c.data.place, country },
      status: 'published' as const,
      ...extra,
    },
  }
}

function job(title: string, extra: Partial<Job>) {
  const j = blank('job')
  return { ...j, data: { ...j.data, title, status: 'published' as const, ...extra } }
}

describe('records', () => {
  it('every field has a default, and bad values are replaced rather than kept', () => {
    const j = blank('job').data
    expect(j.status).toBe('draft')
    expect(j.pay.kind).toBe('undisclosed')
    expect(blank('cv').data.sections).toEqual([...CV_SECTIONS])
    const odd = RecruitContentSchema.parse({
      type: 'job',
      data: {
        title: 7,
        pay: { kind: 'free money', currency: 'dollars', min: -5 },
        deadline: 'soon',
      },
    })
    expect(odd.data).toMatchObject({ title: '', deadline: '' })
    if (odd.type === 'job') {
      expect(odd.data.pay.kind).toBe('undisclosed')
      expect(odd.data.pay.currency).toBe('USD')
      expect(odd.data.pay.min).toBeUndefined()
    }
  })

  it('only small re-drawn pictures are kept: never SVG or a script', () => {
    const t = (photo: string) => TalentSchema.parse({ photo }).photo
    expect(t('data:image/png;base64,iVBORw0KGgo=')).toBe(
      'data:image/png;base64,iVBORw0KGgo=',
    )
    expect(t('data:image/svg+xml;base64,PHN2Zz4=')).toBe('')
    expect(t('javascript:alert(1)')).toBe('')
    expect(t('https://example.com/me.jpg')).toBe('')
    expect(pictureProblem({ type: 'image/svg+xml', size: 10 })).toMatch(/PNG/)
    expect(pictureProblem({ type: 'image/png', size: 6 * 1024 * 1024 })).toMatch(/5 MB/)
    expect(pictureProblem({ type: 'image/jpeg', size: 2000 })).toBeNull()
    expect(fitWithin(1000, 500, 256)).toEqual([256, 128])
  })

  it('are saved, changed, listed and deleted in the database, and survive reopening it', async () => {
    const created = await createRecord(company('Kairaba Logistics', 'GM'), database)
    expect(created.kind).toBe('recruit')
    expect(created.title).toBe('Kairaba Logistics')
    expect(created.owner).toBeUndefined()

    const changed = {
      ...created.content,
      data: { ...created.content.data, industry: 'Transport' },
    }
    await saveRecord(created.id, changed, database)

    // A fresh connection to the same database, as after a reload.
    const again = new WorkSimDatabase(database.name)
    const [loaded] = await listRecords('company', again)
    expect(loaded.content.data.industry).toBe('Transport')
    again.close()

    await deleteRecord(created.id, database)
    expect(await listRecords('company', database)).toHaveLength(0)
    expect(await getDocument(created.id, database)).toBeUndefined()
  })

  it('deleting a company deletes the jobs it posted, and only those', async () => {
    const a = await createRecord(company('A', 'GM'), database)
    const b = await createRecord(company('B', 'NG'), database)
    await createRecord(job('One', { companyId: a.id }), database)
    await createRecord(job('Two', { companyId: a.id }), database)
    await createRecord(job('Three', { companyId: b.id }), database)
    expect(await deleteCompany(a.id, database)).toBe(2)
    const left = await listRecords('job', database)
    expect(left.map((j) => j.content.data.title)).toEqual(['Three'])
  })

  it('are named after what they are about, and described for file lists', () => {
    expect(titleOf(blank('cv'))).toBe('CV')
    const letter = blank('letter')
    letter.data.jobTitle = 'Accountant'
    letter.data.company = 'Trust Bank'
    expect(titleOf(letter)).toBe('Accountant – Trust Bank')
    expect(describeRecruit(job('X', {}))).toBe('Job posting, published')
    expect(DocumentSchema.safeParse({}).success).toBe(false)
  })
})

describe('countries, places and money', () => {
  it('has every country, with its calling code and usual currency', () => {
    const all = allCountries()
    expect(all.length).toBeGreaterThanOrEqual(200)
    expect(all.some((c) => c.code === 'GM')).toBe(true)
    for (const { code } of all) {
      expect(dialCode(code), code).toMatch(/^\d{1,3}$/)
      expect(usualCurrency(code), code).toMatch(/^[A-Z]{3}$/)
    }
    expect(dialCode('GM')).toBe('220')
    expect(usualCurrency('GM')).toBe('GMD')
    expect(usualCurrency('NG')).toBe('NGN')
    expect(usualCurrency('SN')).toBe('XOF')
    expect(usualCurrency('CM')).toBe('XAF')
    expect(divisionName('US')).toBe('State')
    expect(divisionName('GM')).toBe('Region')
    expect(internationalPhone('7123456', 'GM')).toBe('+220 7123456')
    expect(internationalPhone('07700 900123', 'GB')).toBe('+44 7700 900123')
    expect(internationalPhone('+234 803 000 0000', 'GM')).toBe('+234 803 000 0000')
  })

  it('shows salaries in their own currency, never converted', () => {
    expect(allCurrencies()[0]).toBe('GMD')
    expect(allCurrencies()).toEqual(
      expect.arrayContaining(['NGN', 'GHS', 'XOF', 'XAF', 'ZAR', 'AED']),
    )
    expect(money(25000, 'GMD')).toBe('GMD 25,000')
    expect(
      payText({
        kind: 'range',
        currency: 'GMD',
        min: 25000,
        max: 35000,
        period: 'month',
      }),
    ).toBe('GMD 25,000 – 35,000 / month')
    expect(payText({ kind: 'range', currency: 'GBP', min: 18.5, period: 'hour' })).toBe(
      'From GBP 18.50 / hour',
    )
    expect(payText({ kind: 'negotiable', currency: 'NGN', period: 'month' })).toBe(
      'Negotiable',
    )
    expect(
      payText({ kind: 'undisclosed', currency: 'GMD', period: 'month', note: 'Grade D' }),
    ).toBe('Grade D')
    // A minimum in one currency never matches a salary in another.
    const naira = {
      kind: 'range' as const,
      currency: 'NGN',
      min: 400000,
      max: 600000,
      period: 'month' as const,
    }
    expect(paysAtLeast(naira, 500000, 'NGN', 'month')).toBe(true)
    expect(paysAtLeast(naira, 500, 'USD', 'month')).toBe(false)
    expect(paysAtLeast(naira, 500000, 'NGN', 'year')).toBe(false)
  })
})

describe("GamHub Jobs' own listings", () => {
  const g = gamhubListings()

  it('are all there, valid, with jobs linked to their companies', () => {
    // v94's 10 company profiles, and 11 companies named only in their adverts.
    expect(g.companies).toHaveLength(21)
    expect(g.jobs).toHaveLength(20)
    expect(g.talent).toHaveLength(6)
    const ids = new Set(g.companies.map((c) => c.id))
    for (const j of g.jobs) {
      // "a-reputable-company" is how GamHub Jobs lists employers that are not named.
      if (j.companyRef !== 'a-reputable-company')
        expect(ids.has(j.companyRef), j.id).toBe(true)
      expect(j.data.place.country).toBe('GM')
      expect(j.data.deadline).toMatch(/^(\d{4}-\d{2}-\d{2})?$/)
      expect(j.data.status).toBe('published')
    }
  })

  it('carry no contact details, links or photos of talent, and no outside pictures', () => {
    for (const t of g.talent) {
      expect(t.data).toMatchObject({ email: '', phone: '', link: '', photo: '' })
    }
    for (const c of g.companies) expect(c.data.logo).toBe('')
  })
})

describe('the boards', () => {
  it('show published records and GamHub Jobs listings, never drafts', async () => {
    const co = await createRecord(company('Banjul Bakers', 'GM'), database)
    await createRecord(job('Baker', { companyId: co.id }), database)
    await createRecord(
      {
        ...job('Secret', { companyId: co.id }),
        data: { ...job('Secret', {}).data, status: 'draft' },
      },
      database,
    )
    const records = [
      ...(await listRecords('company', database)),
      ...(await listRecords('job', database)),
    ]
    const boards = buildBoards(records)
    expect(
      boards.jobs.some(
        (j) => j.job.title === 'Baker' && j.company?.company.name === 'Banjul Bakers',
      ),
    ).toBe(true)
    expect(boards.jobs.some((j) => j.job.title === 'Secret')).toBe(false)
    expect(boards.jobs.filter((j) => j.source === 'gamhub')).toHaveLength(20)
    expect(buildBoards(records, false).jobs).toHaveLength(1)
  })

  it('know when a job has closed and who may apply', () => {
    const j = JobSchema.parse({ deadline: '2026-11-27', place: { country: 'GM' } })
    expect(isClosed(j, TODAY)).toBe(true)
    expect(isClosed({ ...j, deadline: '' }, TODAY)).toBe(false)
    expect(mayApplyFrom(j, 'GM')).toBe(true)
    expect(mayApplyFrom(j, 'SN')).toBe(false)
    expect(
      mayApplyFrom({ ...j, openTo: 'countries', eligibleCountries: ['SN', 'GH'] }, 'SN'),
    ).toBe(true)
    expect(mayApplyFrom({ ...j, openTo: 'worldwide' }, 'JP')).toBe(true)
  })

  it('page through long lists', () => {
    const items = Array.from({ length: 30 }, (_, i) => i)
    expect(page(items, 1).items).toHaveLength(PAGE_SIZE)
    expect(page(items, 3).items).toEqual([24, 25, 26, 27, 28, 29])
    expect(page(items, 9).pages).toBe(3)
  })
})

describe('international acceptance', () => {
  async function postings() {
    const gm = await createRecord(company('Serrekunda Fresh', 'GM'), database)
    const ng = await createRecord(company('Lagos Ledger', 'NG'), database)
    const uk = await createRecord(company('Leeds Analytics', 'GB'), database)
    const pay = (currency: string, min: number, max: number) => ({
      kind: 'range' as const,
      currency,
      min,
      max,
      period: 'month' as const,
      note: '',
    })
    await createRecord(
      job('Store Supervisor', {
        companyId: gm.id,
        pay: pay('GMD', 15000, 20000),
        place: { country: 'GM', region: 'Kanifing', city: 'Serrekunda', address: '' },
      }),
      database,
    )
    await createRecord(
      job('Accountant', {
        companyId: ng.id,
        pay: pay('NGN', 400000, 600000),
        place: { country: 'NG', region: 'Lagos', city: 'Ikeja', address: '' },
      }),
      database,
    )
    await createRecord(
      job('Data Analyst', {
        companyId: uk.id,
        pay: pay('GBP', 2500, 3200),
        place: { country: 'GB', region: 'West Yorkshire', city: 'Leeds', address: '' },
        openTo: 'countries',
        eligibleCountries: ['GB', 'IE'],
        visa: 'yes',
        relocation: true,
      }),
      database,
    )
    await createRecord(
      job('Remote Support Engineer', {
        companyId: uk.id,
        arrangement: 'remote',
        openTo: 'worldwide',
        pay: pay('USD', 1500, 2200),
        place: { country: 'GB', region: '', city: '', address: '' },
      }),
      database,
    )
    await createRecord(
      job('West Africa Field Officer', {
        companyId: ng.id,
        arrangement: 'remote',
        openTo: 'countries',
        eligibleCountries: ['GM', 'SN', 'GH'],
        pay: pay('XOF', 300000, 400000),
        place: { country: 'NG', region: '', city: '', address: '' },
      }),
      database,
    )
    const records = [
      ...(await listRecords('company', database)),
      ...(await listRecords('job', database)),
    ]
    return buildBoards(records, false)
  }

  it('employers in The Gambia, Nigeria and the UK post in GMD, NGN and GBP, kept as posted', async () => {
    const b = await postings()
    const by = (t: string) => b.jobs.find((j) => j.job.title === t)
    expect(payText(by('Store Supervisor')?.job.pay ?? blank('job').data.pay)).toBe(
      'GMD 15,000 – 20,000 / month',
    )
    expect(by('Accountant')?.job.pay.currency).toBe('NGN')
    expect(by('Data Analyst')?.job.pay).toMatchObject({
      currency: 'GBP',
      min: 2500,
      max: 3200,
    })
  })

  it('a Gambian job seeker finds every job open to them, including international remote ones', async () => {
    const b = await postings()
    const mine = filterJobs(b.jobs, { ...NO_JOB_FILTER, openToMe: 'GM' }, TODAY).map(
      (j) => j.job.title,
    )
    expect(mine.sort()).toEqual([
      'Remote Support Engineer',
      'Store Supervisor',
      'West Africa Field Officer',
    ])
    const remote = filterJobs(
      b.jobs,
      { ...NO_JOB_FILTER, internationalRemote: true },
      TODAY,
    )
    expect(remote.map((j) => j.job.title).sort()).toEqual([
      'Remote Support Engineer',
      'West Africa Field Officer',
    ])
    // Someone in Ireland may apply to the Leeds job; someone in Kenya may not.
    expect(
      filterJobs(b.jobs, { ...NO_JOB_FILTER, openToMe: 'IE' }, TODAY).map(
        (j) => j.job.title,
      ),
    ).toContain('Data Analyst')
    expect(
      filterJobs(b.jobs, { ...NO_JOB_FILTER, openToMe: 'KE' }, TODAY).map(
        (j) => j.job.title,
      ),
    ).not.toContain('Data Analyst')
  })

  it('searches by country, region or city, currency and salary', async () => {
    const b = await postings()
    const titles = (f: Partial<typeof NO_JOB_FILTER>) =>
      filterJobs(b.jobs, { ...NO_JOB_FILTER, ...f }, TODAY).map((j) => j.job.title)
    expect(titles({ country: 'NG' }).sort()).toEqual([
      'Accountant',
      'West Africa Field Officer',
    ])
    expect(titles({ place: 'ikeja' })).toEqual(['Accountant'])
    expect(titles({ place: 'Kanifing' })).toEqual(['Store Supervisor'])
    expect(titles({ currency: 'GBP' })).toEqual(['Data Analyst'])
    expect(titles({ currency: 'NGN', minPay: 500000, period: 'month' })).toEqual([
      'Accountant',
    ])
    expect(titles({ currency: 'NGN', minPay: 700000 })).toEqual([])
    expect(titles({ sort: 'title' })[0]).toBe('Accountant')
  })

  it('talent anywhere is found by where they live and where they want to work', () => {
    const t = (name: string, extra: object) => ({
      key: name,
      source: 'mine' as const,
      updatedAt: 0,
      talent: TalentSchema.parse({ name, status: 'published', ...extra }),
    })
    const list = [
      t('Awa', {
        place: { country: 'GM', city: 'Brikama' },
        preferredCountries: ['SN'],
        relocate: true,
      }),
      t('Chidi', { place: { country: 'NG', city: 'Abuja' }, remote: 'only' }),
      t('Mei', { place: { country: 'SG', city: 'Singapore' }, relocate: true }),
    ]
    const names = (f: Partial<typeof NO_TALENT_FILTER>) =>
      filterTalent(list, { ...NO_TALENT_FILTER, ...f }).map((x) => x.talent.name)
    expect(names({ country: 'NG' })).toEqual(['Chidi'])
    expect(names({ place: 'brikama' })).toEqual(['Awa'])
    expect(names({ wantsCountry: 'SN' })).toEqual(['Awa', 'Mei'])
    expect(names({ willingToRelocate: true })).toEqual(['Awa', 'Mei'])
    expect(names({ remote: 'only' })).toEqual(['Chidi'])
  })

  it('companies are found by any country they work in', async () => {
    const b = await postings()
    expect(filterCompanies(b.companies, '', '', 'GB').map((c) => c.company.name)).toEqual(
      ['Leeds Analytics'],
    )
    const withOffice = {
      ...b.companies[0],
      company: {
        ...b.companies[0].company,
        operatesIn: [{ country: 'KE', region: '', city: 'Nairobi', address: '' }],
      },
    }
    expect(filterCompanies([withOffice], '', '', 'KE')).toHaveLength(1)
  })

  it('CVs and letters keep international names, numbers and dates', async () => {
    const cv = cvFromTalent(
      TalentSchema.parse({
        name: 'Zoë Ndiaye-Müller',
        phone: '77 123 45 67',
        place: { country: 'SN', city: 'Dakar' },
        title: 'Ingénieure',
      }),
    )
    expect(cv.phone).toBe('+221 77 123 45 67')
    expect(cv.location).toBe('Dakar, Senegal')
    const fr = { ...cv, language: 'fr' as const }
    expect(headingOf(fr, 'experience')).toBe('Expérience professionnelle')
    expect(letterDate(new Date(2026, 10, 28), 'fr')).toBe('28 novembre 2026')
    expect(letterDate(new Date(2026, 10, 28), 'en', 'month-day-year')).toBe(
      'November 28, 2026',
    )
    expect(letterDate(new Date(2026, 10, 28), 'en', 'year-month-day')).toBe('2026-11-28')
    // Western European letters print; others are reported (and can be printed from the browser).
    expect(unprintable(['Zoë Ndiaye-Müller', 'São Tomé'])).toEqual([])
    expect(unprintable(['مريم', 'OK'])).toEqual(['م', 'ر', 'ي'])
  })
})

describe('the CV', () => {
  const talent = TalentSchema.parse({
    name: 'Fatou Jallow',
    title: 'Senior Marketing Manager',
    email: 'fatou@example.gm',
    summary: 'Results-driven marketer.',
    skills: ['Brand Strategy', 'Google Ads', 'Team Leadership'],
    workHistory: [
      {
        role: 'Marketing Manager',
        company: 'Trust Bank',
        period: '2021 – Present',
        description: 'Ran campaigns.',
        achievements: ['Grew reach 40%'],
      },
    ],
    education: [
      { degree: 'BSc Business', institution: 'UTG', year: '2016', type: 'degree' },
      {
        degree: 'Google Ads',
        institution: 'Google',
        year: '2022',
        type: 'certification',
      },
    ],
    place: { country: 'GM', city: 'Banjul' },
  })

  it('is filled in from the talent profile', () => {
    const cv = cvFromTalent(talent, 'Banking jobs')
    expect(cv.target).toBe('Banking jobs')
    expect(cv.experience[0]).toMatchObject({
      title: 'Marketing Manager',
      org: 'Trust Bank',
    })
    expect(cv.experience[0].desc).toContain('Grew reach 40%')
    expect(cv.education).toHaveLength(1)
    expect(cv.certifications[0].name).toBe('Google Ads')
  })

  it('shows only sections with something in them, in the chosen order', () => {
    const cv = cvFromTalent(talent)
    const layout = cvLayout(cv)
    expect(layout.parts.map((p) => p.id)).toEqual([
      'summary',
      'experience',
      'education',
      'skills',
      'certs',
    ])
    expect(layout.parts[1].blocks[0]).toMatchObject({
      kind: 'entry',
      date: '2021 – Present',
      bullets: ['Ran campaigns.', 'Grew reach 40%'],
    })
    const moved = { ...cv, sections: moveSection(cv.sections, 'skills', -1) }
    expect(
      cvLayout(moved)
        .parts.map((p) => p.id)
        .slice(0, 4),
    ).toEqual(['summary', 'experience', 'skills', 'education'])
    const hidden = { ...cv, sections: toggleSection(cv.sections, 'education') }
    expect(cvLayout(hidden).parts.map((p) => p.id)).not.toContain('education')
    expect(toggleSection(hidden.sections, 'education')).toEqual(cv.sections)
    expect(cvLayout({ ...cv, refsOnRequest: true }).parts.at(-1)?.blocks[0]).toEqual({
      kind: 'text',
      text: 'Available upon request.',
    })
  })

  it('adds WorkSim practice only when asked, under a heading that says it is practice', () => {
    const cv = cvFromTalent(talent)
    const practice = {
      facts: {
        name: 'Fatou',
        careerId: 'marketing',
        skills: { campaigns: 300 },
        tasksPassed: ['Content calendar'],
      },
    }
    expect(cvLayout(cv, practice).parts.some((p) => p.id === 'practice')).toBe(false)
    const part = cvLayout({ ...cv, includePractice: true }, practice).parts.find(
      (p) => p.id === 'practice',
    )
    expect(part?.title).toMatch(/simulation practice/i)
    expect(JSON.stringify(part)).toContain('not employment')
  })

  it('needs a name, a title and a valid email, as in GamHub Jobs', () => {
    expect(cvProblems(blank('cv').data)).toEqual([
      'Full Name',
      'Professional Title',
      'Email',
    ])
    expect(cvProblems({ ...cvFromTalent(talent), email: 'fatou@' })).toEqual([
      'a valid email address',
    ])
    expect(cvProblems(cvFromTalent(talent))).toEqual([])
  })

  it('is made into a real PDF, A4 or US Letter', async () => {
    const cv = cvFromTalent(talent)
    const bytes = await cvPdf(cvLayout(cv), cv, 'Fatou Jallow CV')
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
    const letterSize = await cvPdf(cvLayout(cv), { ...cv, page: 'letter' }, 'CV')
    expect(new TextDecoder('latin1').decode(letterSize)).toMatch(
      /MediaBox \[0 0 612\.? 792\.?\]/,
    )
  })
})

describe('the cover letter', () => {
  const cv = cvFromTalent(
    TalentSchema.parse({
      name: 'Lamin Touray',
      title: 'Accountant',
      email: 'lamin@example.gm',
      summary: 'Chartered accountant with six years in audit. Loves numbers.',
      skills: ['Team Leadership', 'Excel', 'IFRS Reporting'],
      workHistory: [
        {
          role: 'Senior Accountant',
          company: 'GRA',
          period: '2020 – Present',
          description: 'Responsible for preparing monthly reports.',
        },
      ],
    }),
  )
  const boards = buildBoards([])
  const gamhubJob = boards.jobs.find((j) => j.key === 'gamhub:finance-manager-crs')

  it('is written for one job: its title, company, country and where it was seen', () => {
    expect(gamhubJob).toBeDefined()
    const letter = letterFor({ id: 'cv1', cv }, gamhubJob ?? null)
    expect(letter).toMatchObject({
      cvId: 'cv1',
      jobRef: 'gamhub:finance-manager-crs',
      fullname: 'Lamin Touray',
      jobTitle: 'Finance Manager',
      companyCountry: 'GM',
      jobSource: 'GamHub Jobs',
    })
    expect(letter.company).toMatch(/Catholic Relief Services/)
  })

  it("writes each paragraph from the CV and the job, in the chosen tone (GamHub Jobs' writer)", () => {
    const letter = {
      ...letterFor({ id: 'cv1', cv }, gamhubJob ?? null),
      tone: 'confident' as const,
    }
    const ctx = { letter, cv, jobText: 'Excel and IFRS Reporting required' }
    const opening = writeParagraph('opening', ctx)
    expect(opening).toMatch(
      /^I am excited to apply for the role of Finance Manager at Catholic Relief Services/,
    )
    expect(opening).toContain('Chartered accountant with six years in audit.')
    const skills = writeParagraph('skills', ctx)
    expect(skills).toMatch(
      /^I bring a strong background in Excel, IFRS Reporting, Team Leadership\./,
    )
    expect(skills).toContain(
      'In my role as Senior Accountant at GRA, I was responsible for preparing monthly reports.',
    )
    expect(writeParagraph('company', ctx)).toContain('impact your work has in Gambia')
    expect(writeParagraph('closing', ctx)).toContain('lamin@example.gm')
    expect(Object.values(writeAll(ctx)).every((p) => p.length > 40)).toBe(true)
    expect(skillsForJob(['A', 'Excel'], 'needs excel')).toEqual(['Excel', 'A'])
  })

  it('is laid out in its language, with placeholders until written, and made into a PDF', async () => {
    const letter = {
      ...letterFor({ id: 'cv1', cv }, gamhubJob ?? null),
      language: 'fr' as const,
    }
    const layout = letterLayout(letter, new Date(2026, 10, 28))
    expect(layout.subject).toMatch(/^Objet : Candidature au poste de Finance Manager/)
    expect(layout.salutation).toBe('Madame, Monsieur,')
    expect(layout.date).toBe('28 novembre 2026')
    expect(layout.paragraphs[0]).toMatch(/strong interest/)
    const bytes = await letterPdf(layout, letter, 'Letter')
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
  })
})
