/**
 * GamHub Jobs' CV, as in GamHub Jobs v94: the same sections, wording, order
 * and four themes (Classic, Minimal, Bold, Elegant), plus what WorkSim adds:
 * several CV versions, sections that can be reordered or hidden, headings in
 * five languages, A4 or US Letter, and an optional, clearly labelled section
 * for practice done in WorkSim.
 */
import {
  PRACTICE_HEADING,
  PRACTICE_NOTE,
  practisedSkills,
  type PlayerFacts,
} from '../jobs/documents'
import { CAREERS } from '../content/careers'
import { countryName, internationalPhone } from './countries'
import { placeText } from './describe'
import { CV_SECTIONS, CvSchema, type Cv, type CvSection, type Talent } from './schema'

export type DocLanguage = Cv['language']

export const LANGUAGE_NAMES: Record<DocLanguage, string> = {
  en: 'English',
  fr: 'Français',
  pt: 'Português',
  es: 'Español',
  de: 'Deutsch',
}

/** Locale for dates and numbers in a document. */
export function localeOf(
  language: DocLanguage,
  dates: Cv['dates'] = 'day-month-year',
): string {
  if (language === 'en') return dates === 'month-day-year' ? 'en-US' : 'en-GB'
  return { fr: 'fr-FR', pt: 'pt-PT', es: 'es-ES', de: 'de-DE' }[language]
}

const HEADINGS: Record<DocLanguage, Record<Exclude<CvSection, 'practice'>, string>> = {
  en: {
    summary: 'Professional Summary',
    experience: 'Work Experience',
    education: 'Education & Qualifications',
    skills: 'Technical Skills',
    competencies: 'Core Competencies',
    certs: 'Certifications & Professional Training',
    projects: 'Projects & Achievements',
    languages: 'Languages',
    references: 'References',
  },
  fr: {
    summary: 'Profil professionnel',
    experience: 'Expérience professionnelle',
    education: 'Formation et diplômes',
    skills: 'Compétences techniques',
    competencies: 'Compétences clés',
    certs: 'Certifications et formations professionnelles',
    projects: 'Projets et réalisations',
    languages: 'Langues',
    references: 'Références',
  },
  pt: {
    summary: 'Resumo profissional',
    experience: 'Experiência profissional',
    education: 'Formação académica',
    skills: 'Competências técnicas',
    competencies: 'Competências principais',
    certs: 'Certificações e formação profissional',
    projects: 'Projetos e conquistas',
    languages: 'Idiomas',
    references: 'Referências',
  },
  es: {
    summary: 'Perfil profesional',
    experience: 'Experiencia laboral',
    education: 'Formación académica',
    skills: 'Habilidades técnicas',
    competencies: 'Competencias clave',
    certs: 'Certificaciones y formación profesional',
    projects: 'Proyectos y logros',
    languages: 'Idiomas',
    references: 'Referencias',
  },
  de: {
    summary: 'Berufsprofil',
    experience: 'Berufserfahrung',
    education: 'Ausbildung und Qualifikationen',
    skills: 'Fachkenntnisse',
    competencies: 'Kernkompetenzen',
    certs: 'Zertifikate und Weiterbildungen',
    projects: 'Projekte und Erfolge',
    languages: 'Sprachen',
    references: 'Referenzen',
  },
}

const ON_REQUEST: Record<DocLanguage, string> = {
  en: 'Available upon request.',
  fr: 'Disponibles sur demande.',
  pt: 'Disponíveis mediante pedido.',
  es: 'Disponibles a petición.',
  de: 'Auf Anfrage erhältlich.',
}

/** GamHub Jobs' professions (the CV wizard's first step), with their tips. */
export const PROFESSIONS = [
  {
    id: 'marketing',
    label: 'Marketing Specialist',
    tip: 'Highlight campaigns & metrics',
  },
  { id: 'business', label: 'Business Consultant', tip: 'Show measurable impact' },
  { id: 'teacher', label: 'Teacher / Academic', tip: 'List subjects & levels taught' },
  { id: 'software', label: 'Software Developer', tip: 'Link to GitHub / portfolio' },
  { id: 'engineer', label: 'Engineer', tip: 'Include project outcomes' },
  { id: 'data', label: 'Data Analyst', tip: 'List tools: Excel, SQL, Python' },
  { id: 'product', label: 'Product Manager', tip: 'Show product launches' },
  { id: 'uxui', label: 'UI/UX Designer', tip: 'Include case studies' },
  { id: 'graphic', label: 'Graphic Designer', tip: 'Portfolio link is essential' },
  { id: 'writer', label: 'Writer / Journalist', tip: 'Add published work links' },
  {
    id: 'photo',
    label: 'Photographer / Videographer',
    tip: 'Portfolio/Instagram link key',
  },
  { id: 'architect', label: 'Architect / Interior Designer', tip: 'List CAD tools' },
  {
    id: 'finance',
    label: 'Finance / Accounting',
    tip: 'Include certifications (ACCA, CPA)',
  },
  { id: 'scientist', label: 'Scientist / Researcher', tip: 'List research publications' },
  {
    id: 'health',
    label: 'Healthcare / Medical',
    tip: 'Include professional registration',
  },
  { id: 'legal', label: 'Legal Professional', tip: 'List bar admission/qualifications' },
  { id: 'hr', label: 'HR Specialist', tip: 'Quantify people managed' },
  { id: 'sales', label: 'Sales / Customer Success', tip: 'Show revenue targets met' },
  { id: 'pm', label: 'Project Manager', tip: 'Include PM certifications (PMP, PRINCE2)' },
  { id: 'student', label: 'Student / Graduate', tip: 'Lead with education section' },
  { id: 'freelance', label: 'Freelancer / Self-Employed', tip: 'List major clients' },
] as const

/** Projects are called what the profession calls them (as in GamHub Jobs). */
const PROJECT_LABELS: Record<string, string> = {
  uxui: 'Case Studies',
  graphic: 'Case Studies',
  writer: 'Published Work',
  photo: 'Portfolio',
  scientist: 'Research & Publications',
}

export function headingOf(cv: Cv, section: CvSection): string {
  if (section === 'practice') return PRACTICE_HEADING
  if (section === 'projects' && cv.language === 'en' && PROJECT_LABELS[cv.profession])
    return PROJECT_LABELS[cv.profession]
  return HEADINGS[cv.language][section]
}

/** Country conventions: tips shown while writing, never enforced. */
export function marketTips(country: string): string[] {
  switch (country) {
    case 'US':
    case 'CA':
      return [
        'In the United States and Canada a CV is usually called a résumé: one or two pages, US Letter in the US.',
        'Leave out the photo, date of birth and marital status.',
      ]
    case 'GB':
    case 'IE':
      return [
        'Two pages is usual. Leave out the photo and date of birth.',
        'References are often given as "available upon request".',
      ]
    case 'DE':
    case 'AT':
    case 'CH':
      return [
        'A professional photo is still common, and a precise timeline (month and year) is expected.',
        'Headings in German suit German-speaking employers.',
      ]
    case 'FR':
    case 'SN':
    case 'CI':
      return ['French-speaking employers often expect the CV in French: choose Français.']
    case 'AE':
    case 'SA':
    case 'QA':
      return ['A photo is common in the Gulf. Say which visa you hold, if you wish to.']
    case 'GM':
    case 'NG':
    case 'GH':
    case 'SL':
    case 'LR':
      return [
        'Two pages is usual. Professional qualifications (ACCA, CIMA…) carry a lot of weight.',
        'References with contact details are commonly included.',
      ]
    default:
      return []
  }
}

/** A new CV version, from the talent profile where there is one. */
export function cvFromTalent(t: Talent | null, target = ''): Cv {
  const base = CvSchema.parse({})
  if (!t) return { ...base, target }
  return CvSchema.parse({
    ...base,
    target,
    targetCountry: t.preferredCountries[0] ?? t.place.country,
    fullname: t.name,
    title: t.title,
    email: t.email,
    phone: internationalPhone(t.phone, t.place.country),
    location: placeText({ ...t.place, region: '' }),
    linkedin: t.link,
    summary: t.summary,
    photo: t.photo,
    skills: t.skills,
    experience: t.workHistory.map((w) => ({
      title: w.role,
      org: w.company,
      duration: w.period,
      desc: [w.description, ...w.achievements].filter(Boolean).join('\n'),
    })),
    education: t.education
      .filter((e) => e.type !== 'certification')
      .map((e) => ({
        qualification: e.degree,
        institution: e.institution,
        year: e.year,
      })),
    certifications: t.education
      .filter((e) => e.type === 'certification')
      .map((e) => ({ name: e.degree, org: e.institution, year: e.year })),
    languages: t.languages,
    achievements: t.portfolio.map((p) => ({
      title: p.title,
      tools: p.technologies.join(', '),
      desc: p.description,
      link: p.url,
    })),
  })
}

// ---- What is printed ------------------------------------------------------

export type CvBlock =
  | {
      kind: 'entry'
      title: string
      sub: string
      date: string
      bullets: string[]
      meta?: string
      link?: string
    }
  | { kind: 'text'; text: string }
  | { kind: 'grid'; items: string[] }
  | { kind: 'refs'; refs: Array<{ name: string; role: string; contact: string }> }

export interface CvPart {
  id: CvSection
  title: string
  blocks: CvBlock[]
}

export interface CvLayout {
  name: string
  title: string
  contacts: string[]
  photo: string
  parts: CvPart[]
}

const filled = (...v: string[]) => v.some((x) => x.trim())
const bullets = (text: string) =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[•\-–*·]+\s*/, '').trim())
    .filter(Boolean)
const displayUrl = (url: string) => url.replace(/^https?:\/\//i, '').replace(/\/$/, '')

/** The facts about WorkSim practice, when the player chose to include them. */
export interface Practice {
  facts: PlayerFacts
}

function practiceBlocks(practice: Practice | null): CvBlock[] {
  if (!practice) return []
  const { facts } = practice
  const skills = practisedSkills(facts.skills)
  if (!skills.length && !facts.tasksPassed.length) return []
  const career = CAREERS.find((c) => c.id === facts.careerId)
  return [
    { kind: 'text', text: PRACTICE_NOTE },
    ...(skills.length
      ? [
          {
            kind: 'text' as const,
            text: `Skills practised: ${skills.map((s) => `${s.name} (${s.level.toLowerCase()} in the game)`).join('; ')}.`,
          },
        ]
      : []),
    ...(facts.tasksPassed.length
      ? [
          {
            kind: 'text' as const,
            text: `Simulated ${career?.name.toLowerCase() ?? 'workplace'} tasks completed: ${facts.tasksPassed.length} (for example: ${facts.tasksPassed.slice(0, 4).join('; ')}).`,
          },
        ]
      : []),
  ]
}

/**
 * What the CV shows, in order: only sections with something in them, as in
 * GamHub Jobs (no empty headings, no placeholder text).
 */
export function cvLayout(cv: Cv, practice: Practice | null = null): CvLayout {
  const blocks: Record<CvSection, CvBlock[]> = {
    summary: cv.summary.trim() ? [{ kind: 'text', text: cv.summary.trim() }] : [],
    experience: cv.experience
      .filter((e) => filled(e.title, e.org, e.duration, e.desc))
      .map((e) => ({
        kind: 'entry',
        title: e.title.trim() || e.org.trim(),
        sub: e.title.trim() ? e.org.trim() : '',
        date: e.duration.trim(),
        bullets: bullets(e.desc),
      })),
    education: cv.education
      .filter((e) => filled(e.qualification, e.institution, e.year))
      .map((e) => ({
        kind: 'entry',
        title: e.qualification.trim() || e.institution.trim(),
        sub: e.qualification.trim() ? e.institution.trim() : '',
        date: e.year.trim(),
        bullets: [],
      })),
    skills: cv.skills.some((s) => s.trim())
      ? [{ kind: 'grid', items: cv.skills.filter((s) => s.trim()) }]
      : [],
    competencies: cv.competencies.some((s) => s.trim())
      ? [{ kind: 'grid', items: cv.competencies.filter((s) => s.trim()) }]
      : [],
    certs: cv.certifications
      .filter((c) => c.name.trim())
      .map((c) => ({
        kind: 'entry',
        title: c.name.trim(),
        sub: c.org.trim(),
        date: c.year.trim(),
        bullets: [],
      })),
    projects: cv.achievements
      .filter((a) => filled(a.title, a.tools, a.desc, a.link))
      .map((a) => ({
        kind: 'entry',
        title: a.title.trim(),
        sub: '',
        date: '',
        bullets: bullets(a.desc),
        ...(a.tools.trim() ? { meta: `Tools & Methods: ${a.tools.trim()}` } : {}),
        ...(/^https?:\/\//i.test(a.link.trim()) ? { link: a.link.trim() } : {}),
      })),
    languages: cv.languages.some((l) => l.lang.trim())
      ? [
          {
            kind: 'grid',
            items: cv.languages
              .filter((l) => l.lang.trim())
              .map((l) =>
                l.level.trim() ? `${l.lang.trim()} — ${l.level.trim()}` : l.lang.trim(),
              ),
          },
        ]
      : [],
    practice: cv.includePractice ? practiceBlocks(practice) : [],
    references: cv.references.some((r) => r.name.trim())
      ? [
          {
            kind: 'refs',
            refs: cv.references
              .filter((r) => r.name.trim())
              .map((r) => ({
                name: r.name.trim(),
                role: [r.pos, r.company].filter((x) => x.trim()).join(', '),
                contact: r.contact.trim(),
              })),
          },
        ]
      : cv.refsOnRequest
        ? [{ kind: 'text', text: ON_REQUEST[cv.language] }]
        : [],
  }
  const order = cv.sections.length ? cv.sections : [...CV_SECTIONS]
  return {
    name: cv.fullname.trim(),
    title: cv.title.trim(),
    contacts: [
      cv.location,
      cv.phone,
      cv.email,
      cv.linkedin ? displayUrl(cv.linkedin) : '',
    ]
      .map((c) => c.trim())
      .filter(Boolean),
    photo: cv.photo,
    parts: order
      .filter((id) => blocks[id].length)
      .map((id) => ({ id, title: headingOf(cv, id), blocks: blocks[id] })),
  }
}

export function cvIsEmpty(layout: CvLayout): boolean {
  return !layout.name && !layout.title && !layout.contacts.length && !layout.parts.length
}

/** Required, as in GamHub Jobs: full name, professional title and a valid email. */
export function cvProblems(cv: Cv): string[] {
  const problems: string[] = []
  if (!cv.fullname.trim()) problems.push('Full Name')
  if (!cv.title.trim()) problems.push('Professional Title')
  if (!cv.email.trim()) problems.push('Email')
  else if (!isEmail(cv.email)) problems.push('a valid email address')
  return problems
}

export function isEmail(text: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim())
}

/** Moves a section up (-1) or down (+1) in the CV. */
export function moveSection(
  sections: CvSection[],
  id: CvSection,
  by: -1 | 1,
): CvSection[] {
  const i = sections.indexOf(id)
  const j = i + by
  if (i < 0 || j < 0 || j >= sections.length) return sections
  const next = [...sections]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

/** Shows or hides a section (hidden ones go back at their usual place). */
export function toggleSection(sections: CvSection[], id: CvSection): CvSection[] {
  if (sections.includes(id)) return sections.filter((s) => s !== id)
  const later = CV_SECTIONS.slice(CV_SECTIONS.indexOf(id) + 1)
  const before = sections.findIndex((s) => later.includes(s))
  if (before < 0) return [...sections, id]
  return [...sections.slice(0, before), id, ...sections.slice(before)]
}

export { countryName }
