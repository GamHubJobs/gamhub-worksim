/**
 * The records of GamHub Jobs inside WorkSim: the player's companies, the jobs
 * they post, their talent profile, their CVs and their cover letters. Each is
 * a saved document of kind 'recruit' (autosaved, in backups, recoverable from
 * the Recycle Bin), kept on this computer.
 *
 * Every field has a default, so records made by an older version of the game
 * still load, and every text has a length limit.
 */
import { z } from 'zod'

const text = (max: number) => z.string().max(max).catch('').default('')
const list = <T extends z.ZodType>(item: T, max: number) =>
  z.array(item).max(max).catch([]).default([])
/** A country code (ISO 3166-1 alpha-2), or '' when not said. */
const country = z
  .string()
  .regex(/^([A-Z]{2})?$/)
  .catch('')
  .default('')
const currency = z
  .string()
  .regex(/^[A-Z]{3}$/)
  .catch('USD')
  .default('USD')
/** A picture the player chose, re-drawn by the game as a small JPEG or PNG. */
const picture = z
  .string()
  .max(400_000)
  .regex(/^(data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)?$/)
  .catch('')
  .default('')
const amount = z.number().min(0).max(1e12).optional().catch(undefined)

export const VisibilitySchema = z
  .enum(['draft', 'published'])
  .catch('draft')
  .default('draft')

export const PlaceSchema = z.object({
  country,
  /** Region, state, province, district… as the country calls it. */
  region: text(120),
  city: text(120),
  address: text(300),
})
export type Place = z.infer<typeof PlaceSchema>
export const NO_PLACE: Place = { country: '', region: '', city: '', address: '' }

export const PaySchema = z.object({
  kind: z
    .enum(['range', 'negotiable', 'undisclosed'])
    .catch('undisclosed')
    .default('undisclosed'),
  currency,
  min: amount,
  max: amount,
  period: z
    .enum(['hour', 'day', 'week', 'month', 'year'])
    .catch('month')
    .default('month'),
  note: text(200),
})

// ---- Companies ------------------------------------------------------------

export const CompanySchema = z.object({
  name: text(160),
  industry: text(80),
  description: text(3000),
  mission: text(1000),
  vision: text(1000),
  email: text(200),
  phone: text(40),
  website: text(500),
  social: text(500),
  size: text(40),
  founded: text(10),
  logo: picture,
  /** Head office. */
  place: PlaceSchema.catch({ ...NO_PLACE }).default({ ...NO_PLACE }),
  /** Other places the company works in. */
  operatesIn: list(PlaceSchema, 40),
  status: VisibilitySchema,
})
export type Company = z.infer<typeof CompanySchema>

// ---- Jobs -----------------------------------------------------------------

export const EMPLOYMENT = [
  'full-time',
  'part-time',
  'contract',
  'freelance',
  'internship',
  'temporary',
  'volunteer',
] as const
export const ARRANGEMENTS = ['onsite', 'hybrid', 'remote'] as const

export const JobSchema = z.object({
  /** The player's company (a recruit document id) that is hiring. */
  companyId: text(40),
  title: text(160),
  department: text(120),
  category: text(80),
  description: text(5000),
  responsibilities: text(3000),
  qualifications: text(3000),
  experience: text(80),
  skills: list(z.string().max(60), 40),
  employment: list(z.enum(EMPLOYMENT), 7),
  arrangement: z.enum(ARRANGEMENTS).catch('onsite').default('onsite'),
  place: PlaceSchema.catch({ ...NO_PLACE }).default({ ...NO_PLACE }),
  /**
   * Who may apply: from the job's own country only, from chosen countries,
   * or from anywhere.
   */
  openTo: z
    .enum(['country', 'countries', 'worldwide'])
    .catch('country')
    .default('country'),
  eligibleCountries: list(z.string().regex(/^[A-Z]{2}$/), 250),
  relocation: z.boolean().catch(false).default(false),
  visa: z.enum(['yes', 'no', 'not-said']).catch('not-said').default('not-said'),
  workPermit: text(500),
  countryRequirements: text(1000),
  pay: PaySchema.catch({
    kind: 'undisclosed',
    currency: 'USD',
    period: 'month',
    note: '',
  }).default({
    kind: 'undisclosed',
    currency: 'USD',
    period: 'month',
    note: '',
  }),
  benefits: list(z.string().max(80), 30),
  apply: z
    .object({
      email: text(200),
      url: text(1000),
      instructions: text(1500),
    })
    .catch({ email: '', url: '', instructions: '' })
    .default({ email: '', url: '', instructions: '' }),
  /** YYYY-MM-DD, or '' for open until filled. */
  deadline: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/)
    .catch('')
    .default(''),
  status: VisibilitySchema,
  /** When it was first published (ms), for "newest first". */
  publishedAt: z.number().optional().catch(undefined),
})
export type Job = z.infer<typeof JobSchema>

// ---- Talent profile -------------------------------------------------------

export const WorkEntrySchema = z.object({
  role: text(120),
  company: text(120),
  period: text(60),
  description: text(1500),
  achievements: list(z.string().max(300), 10),
})
export const EducationEntrySchema = z.object({
  degree: text(160),
  institution: text(160),
  year: text(20),
  type: z
    .enum(['degree', 'certification', 'course', 'other'])
    .catch('degree')
    .default('degree'),
})
export const LanguageSchema = z.object({ lang: text(80), level: text(40) })
export const ProjectSchema = z.object({
  title: text(160),
  category: text(80),
  role: text(120),
  description: text(1500),
  technologies: list(z.string().max(60), 20),
  url: text(1000),
})

export const TalentSchema = z.object({
  name: text(100),
  photo: picture,
  title: text(120),
  category: text(80),
  experience: text(40),
  availability: text(40),
  summary: text(2000),
  skills: list(z.string().max(60), 40),
  workHistory: list(WorkEntrySchema, 20),
  education: list(EducationEntrySchema, 20),
  languages: list(LanguageSchema, 15),
  portfolio: list(ProjectSchema, 12),
  email: text(200),
  phone: text(40),
  link: text(500),
  jobTypes: list(z.enum(EMPLOYMENT), 7),
  place: PlaceSchema.catch({ ...NO_PLACE }).default({ ...NO_PLACE }),
  preferredCountries: list(z.string().regex(/^[A-Z]{2}$/), 50),
  preferredCities: list(z.string().max(80), 20),
  relocate: z.boolean().catch(false).default(false),
  remote: z.enum(['no', 'open', 'only']).catch('open').default('open'),
  pay: PaySchema.optional().catch(undefined),
  /** Only if the player wants to say it (never required). */
  workEligibility: text(300),
  interests: text(500),
  /** Contact details are shown on the published profile only if the player says so. */
  showContact: z.boolean().catch(false).default(false),
  status: VisibilitySchema,
  publishedAt: z.number().optional().catch(undefined),
})
export type Talent = z.infer<typeof TalentSchema>

// ---- CV -------------------------------------------------------------------

export const CV_THEMES = ['classic', 'minimal', 'bold', 'elegant'] as const
export const CV_SECTIONS = [
  'summary',
  'experience',
  'education',
  'skills',
  'competencies',
  'certs',
  'projects',
  'languages',
  'practice',
  'references',
] as const
export type CvSection = (typeof CV_SECTIONS)[number]
export const DOC_LANGUAGES = ['en', 'fr', 'pt', 'es', 'de'] as const
export const DATE_STYLES = ['day-month-year', 'month-day-year', 'year-month-day'] as const

export const CvSchema = z.object({
  /** What this version is for ("Banking jobs in Ghana"). */
  target: text(160),
  targetCountry: country,
  profession: text(40),
  theme: z.enum(CV_THEMES).catch('classic').default('classic'),
  language: z.enum(DOC_LANGUAGES).catch('en').default('en'),
  dates: z.enum(DATE_STYLES).catch('day-month-year').default('day-month-year'),
  page: z.enum(['a4', 'letter']).catch('a4').default('a4'),
  fullname: text(100),
  title: text(100),
  email: text(200),
  phone: text(40),
  location: text(150),
  linkedin: text(500),
  summary: text(1500),
  photo: picture,
  refsOnRequest: z.boolean().catch(false).default(false),
  skills: list(z.string().max(60), 40),
  competencies: list(z.string().max(60), 30),
  experience: list(
    z.object({ title: text(100), org: text(100), duration: text(60), desc: text(1500) }),
    20,
  ),
  education: list(
    z.object({ qualification: text(160), institution: text(160), year: text(20) }),
    15,
  ),
  achievements: list(
    z.object({ title: text(160), tools: text(200), desc: text(1500), link: text(500) }),
    15,
  ),
  languages: list(LanguageSchema, 15),
  certifications: list(z.object({ name: text(120), org: text(100), year: text(20) }), 20),
  references: list(
    z.object({ name: text(100), pos: text(100), company: text(100), contact: text(100) }),
    6,
  ),
  /** The order of the sections; any left out are hidden. */
  sections: z
    .array(z.enum(CV_SECTIONS))
    .max(CV_SECTIONS.length)
    .catch([...CV_SECTIONS])
    .default([...CV_SECTIONS]),
  /**
   * Adds the practice done in WorkSim, under a heading that says it is
   * practice in a simulation (never as jobs or qualifications). Off unless
   * the player turns it on.
   */
  includePractice: z.boolean().catch(false).default(false),
})
export type Cv = z.infer<typeof CvSchema>

// ---- Cover letter ---------------------------------------------------------

export const TONES = [
  'professional',
  'confident',
  'warm',
  'concise',
  'creative',
  'formal',
] as const
export const LETTER_THEMES = [
  'classic',
  'minimal',
  'warm',
  'bold',
  'sage',
  'navy-gold',
] as const
export const PARAGRAPHS = [
  'opening',
  'skills',
  'achievement',
  'company',
  'closing',
] as const
export type Paragraph = (typeof PARAGRAPHS)[number]

export const LetterSchema = z.object({
  /** The CV it was written from (a recruit document id), if any. */
  cvId: text(40),
  /** The advert it answers: "mine:<id>" or "gamhub:<id>", if any. */
  jobRef: text(120),
  fullname: text(100),
  myTitle: text(100),
  email: text(200),
  phone: text(40),
  location: text(150),
  jobTitle: text(160),
  company: text(160),
  companyCountry: country,
  hiringManager: text(100),
  companyAddress: text(300),
  jobSource: text(100),
  tone: z.enum(TONES).catch('professional').default('professional'),
  theme: z.enum(LETTER_THEMES).catch('classic').default('classic'),
  language: z.enum(DOC_LANGUAGES).catch('en').default('en'),
  page: z.enum(['a4', 'letter']).catch('a4').default('a4'),
  /** As the player wants it printed; '' means today's date when shown. */
  date: text(40),
  paragraphs: z
    .object({
      opening: text(2000),
      skills: text(2000),
      achievement: text(2000),
      company: text(2000),
      closing: text(2000),
    })
    .catch({ opening: '', skills: '', achievement: '', company: '', closing: '' })
    .default({ opening: '', skills: '', achievement: '', company: '', closing: '' }),
  closingPhrase: text(60),
})
export type Letter = z.infer<typeof LetterSchema>

// ---- The saved content ----------------------------------------------------

export const RecruitContentSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('company'), data: CompanySchema }),
  z.object({ type: z.literal('job'), data: JobSchema }),
  z.object({ type: z.literal('talent'), data: TalentSchema }),
  z.object({ type: z.literal('cv'), data: CvSchema }),
  z.object({ type: z.literal('letter'), data: LetterSchema }),
])
export type RecruitContent = z.infer<typeof RecruitContentSchema>
export type RecruitType = RecruitContent['type']

/** A fresh record of each type, with every default filled in. */
export function blank<T extends RecruitType>(
  type: T,
): Extract<RecruitContent, { type: T }> {
  return RecruitContentSchema.parse({ type, data: {} }) as Extract<
    RecruitContent,
    { type: T }
  >
}
