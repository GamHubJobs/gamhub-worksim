/**
 * GamHub Jobs' cover letter, as in v94: the same fields, six tones, six
 * themes, five paragraphs and the same paragraph writer ("Write for me"),
 * which fills a paragraph from the player's CV and the job. It is a fixed
 * set of sentences, not an AI model: free, on this computer, and always
 * editable. WorkSim adds letters for one job at a time (from the board),
 * the company's own country instead of always The Gambia, and the letter's
 * language, date style and page size.
 */
import { countryName } from './countries'
import { localeOf, type DocLanguage } from './cv'
import { placeText } from './describe'
import type { BoardJob } from './board'
import { LetterSchema, PARAGRAPHS, type Cv, type Letter, type Paragraph } from './schema'

export const TONES: Record<
  Letter['tone'],
  { label: string; opener: string; fit: string; energy: string }
> = {
  professional: {
    label: 'Professional',
    opener: 'I am writing to express my interest in',
    fit: 'With a proven track record in',
    energy: 'measured and results-focused',
  },
  confident: {
    label: 'Confident',
    opener: 'I am excited to apply for',
    fit: 'I bring a strong background in',
    energy: 'assertive and achievement-driven',
  },
  warm: {
    label: 'Warm',
    opener: 'It is with great enthusiasm that I apply for',
    fit: 'Throughout my career, I have developed a passion for',
    energy: 'personable and relationship-focused',
  },
  concise: {
    label: 'Concise',
    opener: 'I am applying for',
    fit: 'My key qualifications include',
    energy: 'direct and impact-focused',
  },
  creative: {
    label: 'Creative',
    opener:
      'Storytelling, strategy, and results — these are the things I live for. I am applying for',
    fit: 'My unique blend of skills in',
    energy: 'imaginative and bold',
  },
  formal: {
    label: 'Formal',
    opener: 'I respectfully wish to apply for the position of',
    fit: 'My professional background encompasses',
    energy: 'formal and thorough',
  },
}

export const PLACEHOLDERS: Record<Paragraph, string> = {
  opening:
    'I am writing to express my strong interest in this position at your organisation.',
  skills:
    'With over [X] years of experience in [field], I have developed expertise in [skill 1], [skill 2], and [skill 3].',
  achievement:
    'In my most recent position at [Company], I led a project that resulted in [outcome].',
  company: 'I am particularly drawn to [Company] because of [specific reason].',
  closing:
    'Thank you sincerely for your time and consideration. I would welcome the opportunity to discuss how my background can contribute to your team.',
}

export const PARAGRAPH_NAMES: Record<Paragraph, string> = {
  opening: 'Opening',
  skills: 'Skills & experience',
  achievement: 'Key achievement',
  company: 'Why this company',
  closing: 'Closing',
}

/** Theme colours: accent, header bar, header text (as in v94's styles). */
export const LETTER_THEMES: Record<
  Letter['theme'],
  { label: string; accent: string; bar: string; barText: string }
> = {
  classic: { label: 'Classic', accent: '#1a3a5c', bar: '#1a3a5c', barText: '#ffffff' },
  minimal: { label: 'Minimal', accent: '#222222', bar: '#f5f5f5', barText: '#222222' },
  warm: { label: 'Warm', accent: '#5a3e2b', bar: '#5a3e2b', barText: '#ffffff' },
  bold: { label: 'Bold', accent: '#c0392b', bar: '#c0392b', barText: '#ffffff' },
  sage: { label: 'Sage', accent: '#2d6a4f', bar: '#2d6a4f', barText: '#ffffff' },
  'navy-gold': {
    label: 'Navy & Gold',
    accent: '#1a2744',
    bar: '#1a2744',
    barText: '#C89B3C',
  },
}

/** Make a phrase read naturally mid-sentence without wrecking proper nouns (v94). */
export function lowerFirst(str: string, force = false): string {
  const t = str.trim()
  if (!t) return ''
  if (/^[A-Z]{2,}/.test(t) || /^I\b/.test(t)) return t
  if (!/^[A-Z]/.test(t)) return t
  if (!force && /\s[A-Z]/.test(t)) return t
  return t.charAt(0).toLowerCase() + t.slice(1)
}

/** First sentence, without breaking on decimals ("3.5 years") or "e.g." (v94). */
export function firstSentence(str: string): string {
  const t = str.trim()
  const m = /^(.*?[^\d]|.*?)(?:[.!?](?=\s+[A-Z])|$)/s.exec(t)
  return (m ? m[0] : t).replace(/[.!?]+$/, '').trim()
}

export interface LetterContext {
  letter: Letter
  /** The CV the letter is written from. */
  cv: Cv | null
  /** The advert's text, to put the skills it asks for first. */
  jobText?: string
}

/** The CV's skills, the ones the advert mentions first. */
export function skillsForJob(skills: string[], jobText = ''): string[] {
  const text = jobText.toLowerCase()
  const named = skills.filter((s) => s.trim())
  if (!text) return named
  const asked = named.filter((s) => text.includes(s.toLowerCase()))
  return [...asked, ...named.filter((s) => !asked.includes(s))]
}

/** One paragraph, written from the CV and the job (v94's writer). */
export function writeParagraph(
  type: Paragraph,
  { letter, cv, jobText }: LetterContext,
): string {
  const tone = TONES[letter.tone]
  const jobTitle = letter.jobTitle.trim() || 'this position'
  const company = letter.company.trim() || 'your organisation'
  const myTitle = letter.myTitle.trim() || 'professional'
  const source = letter.jobSource.trim()
    ? `which I discovered through ${letter.jobSource.trim()}`
    : 'advertised on GamHub Jobs'
  const top = skillsForJob(cv?.skills ?? [], jobText).slice(0, 3)
  const topSkills = top.length
    ? top.join(', ')
    : 'communication, organisation, and leadership'
  const topExp = cv?.experience.find((e) => e.title.trim() && e.org.trim()) ?? null
  const topAch = cv?.achievements.find((a) => a.title.trim()) ?? null
  const summary = cv?.summary.trim() ?? ''
  const email = letter.email.trim() || 'the contact details provided above'
  const where = letter.companyCountry ? ` in ${countryName(letter.companyCountry)}` : ''

  switch (type) {
    case 'opening':
      return `${tone.opener} the role of ${jobTitle} at ${company}, ${source}. As an experienced ${myTitle}, I am confident that my skills and background make me a strong candidate for this opportunity. ${summary ? `${firstSentence(summary)}.` : `I am ${tone.energy} and eager to bring genuine value to your team.`}`
    case 'skills': {
      const did = topExp
        ? lowerFirst(
            firstSentence(topExp.desc).replace(
              /^(i\s+)?(was\s+)?responsible\s+for\s+/i,
              '',
            ),
            true,
          )
        : ''
      return `${tone.fit} ${topSkills}. ${
        topExp
          ? `In my role as ${topExp.title.trim()} at ${topExp.org.trim()}, I was responsible for ${did || 'delivering key outcomes and building strong stakeholder relationships'}.`
          : 'My professional journey has given me a hands-on understanding of what drives results in fast-paced environments.'
      } I am adept at working both independently and within teams, and I consistently prioritise quality, accuracy, and timely delivery.`
    }
    case 'achievement':
      if (topAch)
        return `One achievement I am particularly proud of is ${lowerFirst(topAch.title)}. ${topAch.desc.trim() ? `${firstSentence(topAch.desc)}. ` : ''}This experience reinforced my ability to take initiative, manage complexity, and deliver outcomes that matter — skills I am eager to apply at ${company}.`
      return `Throughout my career, I have consistently delivered results that exceed expectations. I am recognised for my ability to identify opportunities, mobilise resources, and execute with precision — an approach I will bring with me to ${company}.`
    case 'company':
      return `I am especially drawn to ${company} because of the meaningful impact your work has${where || ' in your field'}. I admire your commitment to excellence and believe that joining your team would allow me to grow while contributing to goals I genuinely care about.`
    case 'closing':
      return `Thank you sincerely for taking the time to consider my application. I would welcome the opportunity to discuss how my experience and enthusiasm can contribute to ${company}'s continued success. I am available for an interview at your earliest convenience and can be reached at ${email}. I look forward to the possibility of joining your team.`
  }
}

/** Every paragraph written, as "Write the whole letter" does. */
export function writeAll(ctx: LetterContext): Letter['paragraphs'] {
  const out = { ...ctx.letter.paragraphs }
  for (const p of PARAGRAPHS) out[p] = writeParagraph(p, ctx)
  return out
}

// ---- A letter for one job -------------------------------------------------

/** A new letter, filled in from a CV and (optionally) a job on the board. */
export function letterFor(
  cv: { id: string; cv: Cv } | null,
  job: BoardJob | null,
): Letter {
  const base = LetterSchema.parse({})
  const c = cv?.cv
  const company = job?.company?.company
  return LetterSchema.parse({
    ...base,
    cvId: cv?.id ?? '',
    jobRef: job?.key ?? '',
    fullname: c?.fullname ?? '',
    myTitle: c?.title ?? '',
    email: c?.email ?? '',
    phone: c?.phone ?? '',
    location: c?.location ?? '',
    language: c?.language ?? 'en',
    page: c?.page ?? 'a4',
    jobTitle: job?.job.title ?? '',
    company: company?.name ?? '',
    companyCountry: job?.job.place.country || company?.place.country || '',
    companyAddress: job ? placeText(job.job.place) : '',
    jobSource: job
      ? job.source === 'gamhub'
        ? 'GamHub Jobs'
        : 'GamHub Jobs (WorkSim)'
      : '',
  })
}

/** The advert's words, for putting the skills it asks for first. */
export function jobText(job: BoardJob | null): string {
  if (!job) return ''
  const j = job.job
  return [
    j.title,
    j.description,
    j.qualifications,
    j.responsibilities,
    j.skills.join(' '),
  ].join(' ')
}

// ---- What is printed ------------------------------------------------------

const SUBJECT: Record<DocLanguage, (job: string, company: string) => string> = {
  en: (j, c) =>
    j && c
      ? `Re: Application for ${j} — ${c}`
      : j
        ? `Re: Application for ${j}`
        : 'Cover Letter',
  fr: (j, c) =>
    j
      ? `Objet : Candidature au poste de ${j}${c ? ` — ${c}` : ''}`
      : 'Lettre de motivation',
  pt: (j, c) =>
    j ? `Assunto: Candidatura para ${j}${c ? ` — ${c}` : ''}` : 'Carta de apresentação',
  es: (j, c) =>
    j
      ? `Asunto: Solicitud para el puesto de ${j}${c ? ` — ${c}` : ''}`
      : 'Carta de presentación',
  de: (j, c) => (j ? `Betreff: Bewerbung als ${j}${c ? ` — ${c}` : ''}` : 'Anschreiben'),
}

const DEAR: Record<DocLanguage, (name: string) => string> = {
  en: (n) => (n ? `Dear ${n},` : 'Dear Hiring Manager,'),
  fr: (n) => (n ? `${n},` : 'Madame, Monsieur,'),
  pt: (n) => (n ? `Exmo(a). ${n},` : 'Exmos. Senhores,'),
  es: (n) => (n ? `Estimado/a ${n}:` : 'Estimados señores:'),
  de: (n) => (n ? `Sehr geehrte/r ${n},` : 'Sehr geehrte Damen und Herren,'),
}

export const CLOSINGS: Record<DocLanguage, string> = {
  en: 'Yours sincerely,',
  fr: 'Veuillez agréer mes salutations distinguées,',
  pt: 'Com os melhores cumprimentos,',
  es: 'Atentamente,',
  de: 'Mit freundlichen Grüßen',
}

/** A date as a letter shows it, in the letter's language. */
export function letterDate(
  date: Date,
  language: DocLanguage,
  style: 'day-month-year' | 'month-day-year' | 'year-month-day' = 'day-month-year',
): string {
  if (style === 'year-month-day') {
    const p = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`
  }
  return date.toLocaleDateString(localeOf(language, style), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export interface LetterLayout {
  name: string
  title: string
  contacts: string[]
  date: string
  recipient: string[]
  subject: string
  salutation: string
  paragraphs: string[]
  closing: string
}

/** What the letter shows (empty paragraphs show their placeholder, as in v94). */
export function letterLayout(letter: Letter, today: Date = new Date()): LetterLayout {
  const l = letter
  return {
    name: l.fullname.trim() || 'Your Name',
    title: l.myTitle.trim() || 'Professional Title',
    contacts: [l.email, l.phone, l.location].map((c) => c.trim()).filter(Boolean),
    date: l.date.trim() || letterDate(today, l.language),
    recipient: [l.hiringManager, l.company, l.companyAddress]
      .map((c) => c.trim())
      .filter(Boolean),
    subject: SUBJECT[l.language](l.jobTitle.trim(), l.company.trim()),
    salutation: DEAR[l.language](l.hiringManager.trim()),
    paragraphs: PARAGRAPHS.map((p) => l.paragraphs[p].trim() || PLACEHOLDERS[p]).filter(
      Boolean,
    ),
    closing: l.closingPhrase.trim() || CLOSINGS[l.language],
  }
}

/** Whether any paragraph is still a placeholder (not to be sent like that). */
export function hasPlaceholders(letter: Letter): boolean {
  return PARAGRAPHS.some((p) => !letter.paragraphs[p].trim())
}
