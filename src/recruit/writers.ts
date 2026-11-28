/**
 * GamHub Jobs' writing helpers (v94's "answer a few questions" wizards):
 * a job description, its requirements, a company description and a talent
 * summary, each put together from the player's own answers. Fixed sentences,
 * not an AI model: free, on this computer, and always editable afterwards.
 * Unlike v94, the talent summary's first sentence is not chosen at random,
 * so the same answers always give the same text.
 */

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s)
const noStop = (s: string) => s.trim().replace(/\.$/, '')
const split = (raw: string) =>
  raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
const a = (word: string) => (/^[aeiou]/i.test(word) ? 'An' : 'A')

export interface JobDescriptionAnswers {
  purpose: string
  department: string
  manager: string
  environment: 'on-site' | 'remote' | 'hybrid'
  employment: string
  schedule: string
  responsibilities: string
  tasks: string
  growth: string
  whyJoin: string
  additional: string
}

export function jobDescription(q: Partial<JobDescriptionAnswers>): string {
  const purpose = q.purpose?.trim() || 'contribute to the success of our team'
  const department = q.department?.trim() || 'our team'
  const employment = q.employment?.trim() || 'Full Time'
  let intro = `We are looking for a ${employment.toLowerCase()} team member to join ${department}${q.manager?.trim() ? `, reporting to the ${q.manager.trim()}` : ''}.`
  intro += ` In this ${q.environment ?? 'on-site'} role, you will ${noStop(lowerFirst(purpose))}.`
  if (q.schedule?.trim()) intro += ` The typical schedule is ${q.schedule.trim()}.`
  const blocks = [intro]
  const items = split(q.responsibilities ?? '')
  if (items.length)
    blocks.push(`Key Responsibilities:\n${items.map((i) => `• ${cap(i)}`).join('\n')}`)
  if (q.tasks?.trim())
    blocks.push(`A typical day involves ${noStop(lowerFirst(q.tasks))}.`)
  const why: string[] = []
  if (q.growth?.trim())
    why.push(
      `We offer real opportunities for career growth, including ${noStop(lowerFirst(q.growth))}.`,
    )
  if (q.whyJoin?.trim()) why.push(cap(q.whyJoin.trim()))
  if (why.length) blocks.push(why.join(' '))
  if (q.additional?.trim()) blocks.push(q.additional.trim())
  return blocks.join('\n\n')
}

export interface RequirementsAnswers {
  education: string
  experience: string
  qualifications: string
  technical: string
  soft: string
  certs: string
  languages: string
  nice: string
  physical: string
  other: string
}

export function requirements(q: Partial<RequirementsAnswers>): string {
  const lines: string[] = []
  const t = (s?: string) => s?.trim() ?? ''
  if (t(q.education)) lines.push(`• Minimum education: ${t(q.education)}`)
  if (t(q.experience)) lines.push(`• ${t(q.experience)} of relevant experience`)
  if (t(q.qualifications)) lines.push(`• ${t(q.qualifications)}`)
  if (split(t(q.technical)).length)
    lines.push(`• Proficiency in ${split(t(q.technical)).join(', ')}`)
  if (split(t(q.soft)).length)
    lines.push(
      `• Strong ${split(t(q.soft))
        .map((s) => s.toLowerCase())
        .join(', ')} skills`,
    )
  if (t(q.certs)) lines.push(`• Certifications: ${t(q.certs)}`)
  if (t(q.languages)) lines.push(`• Fluency in ${t(q.languages)}`)
  if (t(q.physical)) lines.push(`• ${t(q.physical)}`)
  if (t(q.nice)) lines.push(`• Nice to have: ${t(q.nice)}`)
  if (t(q.other)) lines.push(`• ${t(q.other)}`)
  return lines.join('\n')
}

export interface CompanyAnswers {
  name: string
  industry: string
  location: string
  whatWeDo: string
  mission: string
  culture: string
  strengths: string
  achievements: string
}

export function companyDescription(q: Partial<CompanyAnswers>): string {
  let intro = `${q.name?.trim() || 'This company'} is a company`
  if (q.location?.trim()) intro += ` based in ${q.location.trim()}`
  intro += q.industry?.trim() ? `, operating in the ${q.industry.trim()} industry.` : '.'
  const blocks = [intro]
  if (q.whatWeDo?.trim()) blocks.push(`We ${noStop(lowerFirst(q.whatWeDo))}.`)
  if (q.mission?.trim())
    blocks.push(`Our mission is to ${noStop(lowerFirst(q.mission))}.`)
  if (q.culture?.trim()) blocks.push(cap(q.culture.trim()))
  const strengths = split(q.strengths ?? '')
  if (strengths.length)
    blocks.push(
      `What makes us a great place to work: ${strengths.map(lowerFirst).join(', ')}.`,
    )
  if (q.achievements?.trim()) blocks.push(q.achievements.trim())
  return blocks.join('\n\n')
}

export const SUMMARY_TONES = {
  confident: ['results-driven', 'accomplished'],
  professional: ['dedicated', 'experienced'],
  warm: ['passionate', 'enthusiastic'],
  concise: ['focused', 'effective'],
} as const

export interface SummaryAnswers {
  jobTitle: string
  years: string
  industry: string
  roleLooking: string
  skills: string
  orgTypes: string
  strength: string
  achievement: string
  tone: keyof typeof SUMMARY_TONES
  certs: string
}

export function talentSummary(q: Partial<SummaryAnswers>): string {
  const jobTitle = q.jobTitle?.trim() || 'professional'
  const years = q.years?.trim() || 'several years'
  const industry = q.industry?.trim() || 'my field'
  const [adj] = SUMMARY_TONES[q.tone ?? 'confident']
  const skills = split(q.skills ?? '')
  const skillStr =
    skills.length >= 2
      ? skills.slice(0, 2).join(' and ')
      : (skills[0] ?? 'strong professional skills')
  const orgTypes = q.orgTypes?.trim() || 'a range of organisations'
  const strength = q.strength?.trim() || 'commitment to excellence'
  return (
    `${a(adj)} ${adj} ${jobTitle} with ${years} of experience in the ${industry} sector.` +
    ` Specialising in ${skillStr}, with a proven track record of delivering results at ${orgTypes}.` +
    (q.achievement?.trim()
      ? ` Most recently, ${noStop(q.achievement.toLowerCase())}.`
      : '') +
    (q.certs?.trim() ? ` Holds ${q.certs.trim()}.` : '') +
    ` Recognised for ${noStop(strength.toLowerCase())} and a commitment to continuous professional growth.` +
    (q.roleLooking?.trim()
      ? ` Currently seeking ${noStop(q.roleLooking.toLowerCase())}.`
      : '')
  ).trim()
}
