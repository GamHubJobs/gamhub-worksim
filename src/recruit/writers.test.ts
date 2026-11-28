import { describe, expect, it } from 'vitest'
import { companyProblems, jobProblems, listOf, talentProblems } from './checks'
import { CompanySchema, JobSchema, TalentSchema } from './schema'
import {
  companyDescription,
  jobDescription,
  requirements,
  talentSummary,
} from './writers'

describe("GamHub Jobs' writing helpers", () => {
  it('put a job description together from the answers, as v94 does', () => {
    const text = jobDescription({
      purpose: 'Grow our customer base in the region.',
      department: 'the Sales team',
      manager: 'Head of Sales',
      environment: 'hybrid',
      employment: 'Full Time',
      responsibilities: 'find new clients, keep records up to date',
      growth: 'paid training',
    })
    expect(text).toBe(
      'We are looking for a full time team member to join the Sales team, reporting to the Head of Sales. In this hybrid role, you will grow our customer base in the region.\n\n' +
        'Key Responsibilities:\n• Find new clients\n• Keep records up to date\n\n' +
        'We offer real opportunities for career growth, including paid training.',
    )
    expect(jobDescription({})).toMatch(
      /^We are looking for a full time team member to join our team\./,
    )
  })

  it('list requirements, company descriptions and talent summaries', () => {
    expect(
      requirements({
        education: 'BSc Accounting',
        experience: '3+ years',
        soft: 'Communication, Teamwork',
        languages: 'English and French',
      }),
    ).toBe(
      '• Minimum education: BSc Accounting\n• 3+ years of relevant experience\n• Strong communication, teamwork skills\n• Fluency in English and French',
    )
    expect(
      companyDescription({
        name: 'Kairaba Fresh',
        location: 'Serrekunda',
        industry: 'Retail',
        whatWeDo: 'Sell fresh food',
        strengths: 'Training, Flexible hours',
      }),
    ).toBe(
      'Kairaba Fresh is a company based in Serrekunda, operating in the Retail industry.\n\nWe sell fresh food.\n\nWhat makes us a great place to work: training, flexible hours.',
    )
    const summary = talentSummary({
      jobTitle: 'Accountant',
      years: '6 years',
      industry: 'banking',
      skills: 'IFRS, Audit, Excel',
      tone: 'professional',
    })
    expect(summary).toMatch(
      /^A dedicated Accountant with 6 years of experience in the banking sector\. Specialising in IFRS and Audit/,
    )
    // The same answers always give the same summary (v94 chose at random).
    expect(talentSummary({ jobTitle: 'Accountant' })).toBe(
      talentSummary({ jobTitle: 'Accountant' }),
    )
    expect(talentSummary({ tone: 'warm' })).toMatch(/^A passionate professional/)
  })
})

describe('publishing needs the essentials', () => {
  it('a company: name, country and a valid email', () => {
    expect(companyProblems(CompanySchema.parse({}))).toEqual([
      'the company name',
      'the country',
      'a company email',
    ])
    expect(
      companyProblems(
        CompanySchema.parse({
          name: 'A',
          place: { country: 'GM' },
          email: 'hr@',
          website: 'not a site',
        }),
      ),
    ).toEqual(['a valid company email', 'a valid website address'])
    expect(
      companyProblems(
        CompanySchema.parse({
          name: 'A',
          place: { country: 'GM' },
          email: 'hr@a.gm',
          website: 'a.gm',
        }),
      ),
    ).toEqual([])
  })

  it('a job: title, company, country, type, a real description and how to apply', () => {
    const empty = jobProblems(JobSchema.parse({}), false)
    expect(empty).toEqual([
      'the job title',
      'the company hiring',
      'the country',
      'the job type',
      'a job description of at least 100 characters',
      'how to apply',
    ])
    const ready = JobSchema.parse({
      title: 'Driver',
      place: { country: 'GM' },
      employment: ['full-time'],
      description: 'x'.repeat(100),
      apply: { email: 'jobs@a.gm' },
    })
    expect(jobProblems(ready, true)).toEqual([])
    expect(jobProblems({ ...ready, openTo: 'countries' }, true)).toEqual([
      'the countries applicants may be in',
    ])
    expect(
      jobProblems(
        {
          ...ready,
          pay: {
            kind: 'range',
            currency: 'GMD',
            period: 'month',
            note: '',
            min: 9000,
            max: 5000,
          },
        },
        true,
      ),
    ).toEqual(['a salary range whose top is not below its bottom'])
    expect(
      jobProblems(
        { ...ready, pay: { kind: 'range', currency: 'GMD', period: 'month', note: '' } },
        true,
      ),
    ).toEqual(['the salary amount (or choose "Not disclosed")'])
  })

  it('a talent profile: name, title, category, availability, summary and email; nationality never', () => {
    expect(talentProblems(TalentSchema.parse({}))).toHaveLength(6)
    const ready = TalentSchema.parse({
      name: 'Awa',
      title: 'Supervisor',
      category: 'Sales',
      availability: 'Available Now',
      summary: 'y'.repeat(80),
      email: 'awa@example.gm',
    })
    expect(talentProblems(ready)).toEqual([])
    expect(Object.keys(ready)).not.toContain('nationality')
    expect(listOf(['a', 'b', 'c'])).toBe('a, b and c')
  })
})
