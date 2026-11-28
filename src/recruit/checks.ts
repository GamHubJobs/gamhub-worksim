/**
 * What must be filled in before a record is published (as GamHub Jobs v94's
 * forms require). Drafts can be saved at any time with anything missing.
 */
import { isEmail } from './cv'
import type { Company, Job, Talent } from './schema'

const URL_RE = /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i

export function companyProblems(c: Company): string[] {
  const out: string[] = []
  if (!c.name.trim()) out.push('the company name')
  if (!c.place.country) out.push('the country')
  if (!c.email.trim()) out.push('a company email')
  else if (!isEmail(c.email)) out.push('a valid company email')
  if (c.website.trim() && !URL_RE.test(c.website.trim()))
    out.push('a valid website address')
  return out
}

export const MIN_DESCRIPTION = 100

export function jobProblems(j: Job, companyExists: boolean): string[] {
  const out: string[] = []
  if (!j.title.trim()) out.push('the job title')
  if (!companyExists) out.push('the company hiring')
  if (!j.place.country) out.push('the country')
  if (!j.employment.length) out.push('the job type')
  if (j.description.trim().length < MIN_DESCRIPTION)
    out.push(`a job description of at least ${MIN_DESCRIPTION} characters`)
  if (j.openTo === 'countries' && !j.eligibleCountries.length)
    out.push('the countries applicants may be in')
  if (j.pay.kind === 'range' && j.pay.min === undefined && j.pay.max === undefined)
    out.push('the salary amount (or choose "Not disclosed")')
  if (
    j.pay.kind === 'range' &&
    j.pay.min !== undefined &&
    j.pay.max !== undefined &&
    j.pay.max < j.pay.min
  )
    out.push('a salary range whose top is not below its bottom')
  if (!j.apply.email.trim() && !j.apply.url.trim() && !j.apply.instructions.trim())
    out.push('how to apply')
  if (j.apply.email.trim() && !isEmail(j.apply.email))
    out.push('a valid application email')
  if (j.apply.url.trim() && !URL_RE.test(j.apply.url.trim()))
    out.push('a valid application link')
  return out
}

export const MIN_SUMMARY = 80

export function talentProblems(t: Talent): string[] {
  const out: string[] = []
  if (!t.name.trim()) out.push('your full name')
  if (!t.title.trim()) out.push('your professional title')
  if (!t.category.trim()) out.push('your profession category')
  if (!t.availability.trim()) out.push('your availability')
  if (t.summary.trim().length < MIN_SUMMARY)
    out.push(`a professional summary of at least ${MIN_SUMMARY} characters`)
  if (!t.email.trim()) out.push('a contact email')
  else if (!isEmail(t.email)) out.push('a valid contact email')
  return out
}

/** "the title, the country and the job type". */
export function listOf(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
}
