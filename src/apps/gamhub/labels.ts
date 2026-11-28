/** Names, choices and small helpers for GamHub Jobs' screens (as in v94). */
import { usualCurrency } from '../../recruit/countries'
import type { Job, Talent } from '../../recruit/schema'
import type { z } from 'zod'
import type { PaySchema } from '../../recruit/schema'

export const inputClass =
  'w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-amber-600 focus:outline-none focus:ring-2 focus:ring-amber-200'

export const primaryButton =
  'rounded-md bg-amber-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50'
export const secondaryButton =
  'rounded-md bg-white px-3 py-1.5 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50'

/** The currency usually used in a country, for a salary there. */
export function payInCountry(
  pay: z.infer<typeof PaySchema>,
  country: string,
): z.infer<typeof PaySchema> {
  return country ? { ...pay, currency: usualCurrency(country) } : pay
}

export const EMPLOYMENT_LABELS: Record<Job['employment'][number], string> = {
  'full-time': 'Full Time',
  'part-time': 'Part Time',
  contract: 'Contract',
  freelance: 'Freelance',
  internship: 'Internship',
  temporary: 'Temporary',
  volunteer: 'Volunteer',
}

export const ARRANGEMENT_LABELS: Record<Job['arrangement'], string> = {
  onsite: 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
}

export const REMOTE_LABELS: Record<Talent['remote'], string> = {
  no: 'On-site only',
  open: 'Open to remote',
  only: 'Remote only',
}

/** v94's industries (companies and the employer form). */
export const INDUSTRIES = [
  'Banking & Finance',
  'NGO / Development',
  'Technology & ICT',
  'Healthcare',
  'Education',
  'Government',
  'Hospitality & Tourism',
  'Media & Communications',
  'Construction & Engineering',
  'Agriculture',
  'Retail & FMCG',
  'Transport & Logistics',
  'Energy',
  'Legal',
  'Manufacturing',
  'Other',
]

/** v94's talent categories (also used for jobs). */
export const CATEGORIES = [
  'IT & Tech',
  'Marketing',
  'Finance',
  'Design',
  'NGO / Development',
  'Healthcare',
  'Education',
  'Hospitality',
  'Agriculture',
  'Media',
  'Legal',
  'HR',
  'Government',
  'Sales',
  'Engineering',
  'Administration',
  'Operations',
  'Logistics & Transport',
  'Other',
]

export const EXPERIENCE_LEVELS = [
  'Any level',
  'Entry Level (0–1 yrs)',
  'Junior (1–3 yrs)',
  'Mid-Level (3–5 yrs)',
  'Senior (5–8 yrs)',
  'Lead / Manager (8+ yrs)',
]

export const YEARS = [
  'Less than 1 year',
  '1–3 years',
  '3–5 years',
  '5–10 years',
  '10+ years',
]

export const AVAILABILITY = [
  'Available Now',
  'Open to Offers',
  'Available in 1 Month',
  'Not Looking',
]

/** v94's perks and benefits. */
export const PERKS = [
  'Health Insurance',
  'Transport Allowance',
  'Meal Allowance',
  'Phone Allowance',
  'Training & Dev',
  'Annual Leave',
  'Pension Scheme',
  'Housing Allowance',
  'International Travel',
  'Performance Bonus',
]

export const SIZES = [
  '1–10 employees',
  '11–50 employees',
  '51–200 employees',
  '201–500 employees',
  '500+ employees',
]

export const LANGUAGE_LEVELS = [
  'Native',
  'Fluent',
  'Professional',
  'Intermediate',
  'Basic',
]

/** "2026-12-04" → "4 Dec 2026" (as v94 shows deadlines). */
export function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!m) return iso
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** Today as YYYY-MM-DD, where the player is. */
export function today(now: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

/** A safe link for a website the player typed ("insist.gm" → "https://insist.gm"). */
export function webLink(url: string): string | null {
  const t = url.trim()
  if (!t) return null
  const full = /^https?:\/\//i.test(t) ? t : `https://${t}`
  try {
    const u = new URL(full)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null
  } catch {
    return null
  }
}

/** Initials for a logo or avatar without a picture. */
export function initials(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter((w) => /^[\p{L}\p{N}]/u.test(w))
  return (
    (words.length > 1
      ? `${words[0][0]}${words[1][0]}`
      : (words[0] ?? '?').slice(0, 2)
    ).toUpperCase() || '?'
  )
}
