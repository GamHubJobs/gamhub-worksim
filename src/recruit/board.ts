/**
 * The boards of GamHub Jobs: jobs, companies and talent, from two sources:
 * what the player published here, and GamHub Jobs' own listings (read-only).
 * Drafts never appear on a board. Searching and filtering work on the
 * records themselves; salaries are compared only in their own currency.
 */
import { countryName } from './countries'
import { paysAtLeast, type PayPeriod } from './money'
import type { RecruitDoc } from './repo'
import type { Company, Job, Talent } from './schema'
import { gamhubListings } from './gamhub/listings'

export type Source = 'mine' | 'gamhub'

export interface BoardCompany {
  /** "mine:<document id>" or "gamhub:<listing id>". */
  key: string
  source: Source
  company: Company
  /** More about it, for GamHub Jobs' listings (history, culture…). */
  more: Array<[string, string]>
  updatedAt: number
}

export interface BoardJob {
  key: string
  source: Source
  job: Job
  company: BoardCompany | null
  /** For sorting: when it was published. */
  postedAt: number
}

export interface BoardTalent {
  key: string
  source: Source
  talent: Talent
  updatedAt: number
}

export interface Boards {
  companies: BoardCompany[]
  jobs: BoardJob[]
  talent: BoardTalent[]
}

/** Everything that can be shown, published records only. */
export function buildBoards(records: RecruitDoc[], includeGamhub = true): Boards {
  const companies: BoardCompany[] = []
  const companyById = new Map<string, BoardCompany>()
  const jobs: BoardJob[] = []
  const talent: BoardTalent[] = []

  for (const r of records) {
    if (r.content.type !== 'company') continue
    const entry: BoardCompany = {
      key: `mine:${r.id}`,
      source: 'mine',
      company: r.content.data,
      more: [],
      updatedAt: r.updatedAt,
    }
    // A job shows its company even while the company profile is a draft.
    companyById.set(r.id, entry)
    if (r.content.data.status === 'published') companies.push(entry)
  }
  for (const r of records) {
    if (r.content.type === 'job' && r.content.data.status === 'published')
      jobs.push({
        key: `mine:${r.id}`,
        source: 'mine',
        job: r.content.data,
        company: companyById.get(r.content.data.companyId) ?? null,
        postedAt: r.content.data.publishedAt ?? r.createdAt,
      })
    if (r.content.type === 'talent' && r.content.data.status === 'published')
      talent.push({
        key: `mine:${r.id}`,
        source: 'mine',
        talent: r.content.data,
        updatedAt: r.updatedAt,
      })
  }

  if (includeGamhub) {
    const g = gamhubListings()
    const byRef = new Map<string, BoardCompany>()
    for (const c of g.companies) {
      const entry: BoardCompany = {
        key: `gamhub:${c.id}`,
        source: 'gamhub',
        company: c.data,
        more: c.more,
        updatedAt: 0,
      }
      byRef.set(c.id, entry)
      companies.push(entry)
    }
    for (const j of g.jobs)
      jobs.push({
        key: `gamhub:${j.id}`,
        source: 'gamhub',
        job: j.data,
        company: byRef.get(j.companyRef) ?? null,
        postedAt: j.data.publishedAt ?? 0,
      })
    for (const t of g.talent)
      talent.push({
        key: `gamhub:${t.id}`,
        source: 'gamhub',
        talent: t.data,
        updatedAt: 0,
      })
  }
  return { companies, jobs, talent }
}

// ---- Jobs -----------------------------------------------------------------

export interface JobFilter {
  text: string
  /** Where the job is (ISO code), '' for anywhere. */
  country: string
  /** Region, state, city or district, as typed. */
  place: string
  arrangement: '' | Job['arrangement']
  employment: '' | Job['employment'][number]
  category: string
  /** Only jobs someone living in this country may apply for. */
  openToMe: string
  /** Remote jobs open to applicants from more than one country. */
  internationalRemote: boolean
  currency: string
  /** A minimum salary in `currency` per `period` (0 for none). */
  minPay: number
  period: PayPeriod
  includeClosed: boolean
  sort: 'newest' | 'deadline' | 'pay' | 'title'
}

export const NO_JOB_FILTER: JobFilter = {
  text: '',
  country: '',
  place: '',
  arrangement: '',
  employment: '',
  category: '',
  openToMe: '',
  internationalRemote: false,
  currency: '',
  minPay: 0,
  period: 'month',
  includeClosed: false,
  sort: 'newest',
}

/** Past its closing date (YYYY-MM-DD compared with today's). */
export function isClosed(job: Job, today: string): boolean {
  return job.deadline !== '' && job.deadline < today
}

/** Whether someone living in `country` may apply. */
export function mayApplyFrom(job: Job, country: string): boolean {
  if (!country) return true
  if (job.openTo === 'worldwide') return true
  if (job.openTo === 'countries')
    return job.eligibleCountries.includes(country) || job.place.country === country
  return job.place.country === country
}

const has = (haystack: string, needle: string) =>
  haystack.toLowerCase().includes(needle.trim().toLowerCase())

export function filterJobs(jobs: BoardJob[], f: JobFilter, today: string): BoardJob[] {
  const out = jobs.filter(({ job, company }) => {
    if (!f.includeClosed && isClosed(job, today)) return false
    if (f.text.trim()) {
      const words = [
        job.title,
        job.category,
        job.department,
        job.description,
        job.qualifications,
        job.skills.join(' '),
        company?.company.name ?? '',
      ].join(' ')
      if (
        !f.text
          .trim()
          .split(/\s+/)
          .every((w) => has(words, w))
      )
        return false
    }
    if (f.country && job.place.country !== f.country) return false
    if (f.place.trim()) {
      const where = [job.place.city, job.place.region, job.place.address].join(' ')
      if (!has(where, f.place)) return false
    }
    if (f.arrangement && job.arrangement !== f.arrangement) return false
    if (f.employment && !job.employment.includes(f.employment)) return false
    if (f.category && job.category !== f.category) return false
    if (f.openToMe && !mayApplyFrom(job, f.openToMe)) return false
    if (
      f.internationalRemote &&
      !(job.arrangement === 'remote' && job.openTo !== 'country')
    )
      return false
    if (f.currency && job.pay.currency !== f.currency) return false
    if (
      f.minPay > 0 &&
      !paysAtLeast(job.pay, f.minPay, f.currency || job.pay.currency, f.period)
    )
      return false
    return true
  })
  const top = (j: Job) => (j.pay.kind === 'range' ? (j.pay.max ?? j.pay.min ?? 0) : -1)
  out.sort((a, b) => {
    switch (f.sort) {
      case 'deadline':
        return (a.job.deadline || '9999').localeCompare(b.job.deadline || '9999')
      case 'pay':
        return top(b.job) - top(a.job)
      case 'title':
        return a.job.title.localeCompare(b.job.title)
      default:
        return b.postedAt - a.postedAt
    }
  })
  return out
}

// ---- Talent ---------------------------------------------------------------

export interface TalentFilter {
  text: string
  category: string
  /** Where they live. */
  country: string
  place: string
  /** Wants to work in this country (lives there, prefers it, or will relocate). */
  wantsCountry: string
  willingToRelocate: boolean
  remote: '' | Talent['remote']
  availability: string
}

export const NO_TALENT_FILTER: TalentFilter = {
  text: '',
  category: '',
  country: '',
  place: '',
  wantsCountry: '',
  willingToRelocate: false,
  remote: '',
  availability: '',
}

export function filterTalent(list: BoardTalent[], f: TalentFilter): BoardTalent[] {
  return list.filter(({ talent: t }) => {
    if (f.text.trim()) {
      const words = [t.name, t.title, t.category, t.summary, t.skills.join(' ')].join(' ')
      if (
        !f.text
          .trim()
          .split(/\s+/)
          .every((w) => has(words, w))
      )
        return false
    }
    if (f.category && t.category !== f.category) return false
    if (f.country && t.place.country !== f.country) return false
    if (f.place.trim() && !has(`${t.place.city} ${t.place.region}`, f.place)) return false
    if (f.wantsCountry) {
      const wants =
        t.place.country === f.wantsCountry ||
        t.preferredCountries.includes(f.wantsCountry) ||
        (t.relocate && t.preferredCountries.length === 0)
      if (!wants) return false
    }
    if (f.willingToRelocate && !t.relocate) return false
    if (f.remote && t.remote !== f.remote) return false
    if (f.availability && t.availability !== f.availability) return false
    return true
  })
}

// ---- Companies ------------------------------------------------------------

export function filterCompanies(
  list: BoardCompany[],
  text: string,
  industry: string,
  country: string,
): BoardCompany[] {
  return list
    .filter(({ company: c }) => {
      if (text.trim() && !has(`${c.name} ${c.industry} ${c.description}`, text))
        return false
      if (industry && c.industry !== industry) return false
      if (
        country &&
        c.place.country !== country &&
        !c.operatesIn.some((p) => p.country === country)
      )
        return false
      return true
    })
    .sort((a, b) => a.company.name.localeCompare(b.company.name))
}

/** The distinct values of one field, sorted, for filter choices. */
export function choices(values: string[]): string[] {
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  )
}

/** Countries that appear on a board, for its country filter. */
export function countriesIn(codes: string[]): Array<{ code: string; name: string }> {
  return [...new Set(codes.filter(Boolean))]
    .map((code) => ({ code, name: countryName(code) }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** One page of a list (pages count from 1). */
export const PAGE_SIZE = 12
export function page<T>(items: T[], n: number): { items: T[]; pages: number } {
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const p = Math.min(Math.max(1, n), pages)
  return { items: items.slice((p - 1) * PAGE_SIZE, p * PAGE_SIZE), pages }
}
