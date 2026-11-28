/**
 * GamHub Jobs records in words: a one-line description (for file lists and
 * WorkSim AI) and plain paragraphs (for exports and reports).
 */
import { countryName } from './countries'
import { payText } from './money'
import type { Place, RecruitContent } from './schema'

export const TYPE_NAMES: Record<RecruitContent['type'], string> = {
  company: 'Company profile',
  job: 'Job posting',
  talent: 'Talent profile',
  cv: 'CV',
  letter: 'Cover letter',
}

/** "Kololi, West Coast Region, Gambia". */
export function placeText(place: Place): string {
  return [place.city, place.region, place.country ? countryName(place.country) : '']
    .filter((p) => p.trim())
    .join(', ')
}

export function describeRecruit(content: RecruitContent): string {
  const kind = TYPE_NAMES[content.type]
  switch (content.type) {
    case 'company':
    case 'job':
    case 'talent': {
      const state = content.data.status === 'published' ? 'published' : 'draft'
      return `${kind}, ${state}`
    }
    case 'cv':
      return content.data.target ? `${kind} for ${content.data.target}` : kind
    case 'letter':
      return content.data.jobTitle ? `${kind}: ${content.data.jobTitle}` : kind
  }
}

/** The record as headed paragraphs ([label, text]), leaving out what is empty. */
export function recruitParagraphs(content: RecruitContent): Array<[string, string]> {
  const rows: Array<[string, string]> = []
  const add = (label: string, value: string | undefined) => {
    if (value && value.trim()) rows.push([label, value.trim()])
  }
  switch (content.type) {
    case 'company': {
      const c = content.data
      add('Company', c.name)
      add('Industry', c.industry)
      add('Location', placeText(c.place))
      add('About', c.description)
      add('Mission', c.mission)
      add('Vision', c.vision)
      add('Website', c.website)
      add('Email', c.email)
      add('Phone', c.phone)
      add('Size', c.size)
      add('Founded', c.founded)
      break
    }
    case 'job': {
      const j = content.data
      add('Job title', j.title)
      add('Department', j.department)
      add('Category', j.category)
      add('Location', placeText(j.place))
      add('Arrangement', j.arrangement)
      add('Employment', j.employment.join(', '))
      add('Salary', payText(j.pay))
      add('Description', j.description)
      add('Responsibilities', j.responsibilities)
      add('Qualifications', j.qualifications)
      add('Experience', j.experience)
      add('Skills', j.skills.join(', '))
      add('Benefits', j.benefits.join(', '))
      add('Deadline', j.deadline)
      add(
        'How to apply',
        [j.apply.instructions, j.apply.email, j.apply.url].filter(Boolean).join(' · '),
      )
      break
    }
    case 'talent': {
      const t = content.data
      add('Name', t.name)
      add('Title', t.title)
      add('Location', placeText(t.place))
      add('Summary', t.summary)
      add('Skills', t.skills.join(', '))
      add(
        'Experience',
        t.workHistory.map((w) => `${w.role}, ${w.company} (${w.period})`).join('; '),
      )
      add(
        'Education',
        t.education.map((e) => `${e.degree}, ${e.institution} ${e.year}`).join('; '),
      )
      add('Languages', t.languages.map((l) => `${l.lang} (${l.level})`).join(', '))
      break
    }
    case 'cv': {
      const v = content.data
      add('Name', v.fullname)
      add('Title', v.title)
      add('Summary', v.summary)
      add(
        'Experience',
        v.experience.map((e) => `${e.title}, ${e.org} (${e.duration})`).join('; '),
      )
      add(
        'Education',
        v.education
          .map((e) => `${e.qualification}, ${e.institution} ${e.year}`)
          .join('; '),
      )
      add('Skills', v.skills.join(', '))
      break
    }
    case 'letter': {
      const l = content.data
      add('Position', l.jobTitle)
      add('Company', l.company)
      for (const p of Object.values(l.paragraphs)) add('Paragraph', p)
      break
    }
  }
  return rows
}
