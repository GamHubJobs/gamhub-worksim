// Converts GamHub Jobs v94's listings (companies-data.js, job-listings-data.js,
// talent-board-data.js) into src/recruit/gamhub/listings.json for WorkSim.
// Usage: node convert-gamhub.cjs <v94 folder> <output json>
const fs = require('fs')
const path = require('path')
const vm = require('vm')

const [src, out] = process.argv.slice(2)
const ctx = { window: {}, console }
vm.createContext(ctx)
for (const f of ['companies-data.js', 'job-listings-data.js', 'talent-board-data.js']) {
  vm.runInContext(
    fs.readFileSync(path.join(src, f), 'utf8') +
      '\n;this.__c=typeof companyListings!=="undefined"?companyListings:this.__c;' +
      'this.__j=typeof jobListings!=="undefined"?jobListings:this.__j;' +
      'this.__t=typeof TB_SAMPLE_PROFILES!=="undefined"?TB_SAMPLE_PROFILES:this.__t;',
    ctx,
    { filename: f },
  )
}

const MONTHS = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}
function isoDate(text) {
  const m = /^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})$/.exec(String(text || '').trim())
  if (!m) return ''
  const month = MONTHS[m[2].toLowerCase()]
  return month ? `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''
}
/** "Bijilo, Gambia" → city "Bijilo"; "The Gambia" → no city. */
function gambiaPlace(location) {
  const first = String(location || '')
    .split(',')[0]
    .trim()
  const city = /^(the\s+)?gambia$/i.test(first) || /remote/i.test(first) ? '' : first
  return { country: 'GM', region: '', city, address: '' }
}
const EMPLOYMENT = {
  'full-time': 'full-time',
  'part-time': 'part-time',
  contract: 'contract',
  freelance: 'freelance',
  internship: 'internship',
  temporary: 'temporary',
}
function employment(type) {
  return String(type || '')
    .split(/[,/]/)
    .map((t) => EMPLOYMENT[t.trim().toLowerCase().replace(/\s+/g, '-')])
    .filter(Boolean)
}
const clean = (s) => String(s || '').trim()

const companies = ctx.__c.map((c) => ({
  id: c.id,
  data: {
    name: clean(c.name),
    industry: clean(c.industry),
    description: clean(c.description),
    mission: clean(c.mission),
    vision: clean(c.vision),
    email: clean(c.email),
    phone: clean(c.phone),
    website: clean(c.website),
    social: clean(Object.values(c.social || {})[0]),
    size: clean(c.size),
    founded: clean(c.founded),
    logo: '',
    place: gambiaPlace(c.location),
    operatesIn: [],
    status: 'published',
  },
  more: [
    ['History', clean(c.history)],
    ['Culture', clean(c.culture)],
    ['Benefits', Array.isArray(c.benefits) ? c.benefits.join(', ') : clean(c.benefits)],
  ].filter(([, v]) => v),
}))

// Jobs whose company has no entry in companies-data.js: v94 shows them with an
// empty company name. Their names are taken from the adverts themselves.
// "a-reputable-company" is v94's placeholder for employers that are not
// named, so it gets no company profile.
const NAMED_IN_ADVERT = {
  'srls-gambia': ['Students Revolving Loan Scheme (SRLS)', 'Public Institution'],
  'catholic-relief-services-crs': [
    'Catholic Relief Services (CRS)',
    'Humanitarian Aid & International Development',
  ],
  'sesco-gambia': ['Sustainable Energy Services Company (SESco) Ltd', 'Energy'],
  'nccrm-gambia': [
    'National Early Warning and Response Mechanism Coordinating Centre (NCCRM)',
    'Government',
  ],
  'medisys-gambia-ltd': ['Medisys Gambia Ltd', 'Healthcare'],
  'fsqa-gambia': ['Food Safety and Quality Authority of The Gambia (FSQA)', 'Government'],
  'reliance-financial-services': ['Reliance Financial Services', 'Banking & Finance'],
  'defeat-ncd-partnership': ['Defeat-NCD Partnership', 'Healthcare'],
  'transgambia-bridge-company': [
    'Transgambia Bridge Company Ltd (TBC Ltd)',
    'Transport & Logistics',
  ],
  wave: ['Wave', 'Financial Services'],
  'banjul-international-convention-centre-bicc': [
    'Banjul International Convention Centre Limited (BICC Ltd)',
    'Hospitality & Events',
  ],
}
const known = new Set(companies.map((c) => c.id))
for (const j of ctx.__j) {
  if (known.has(j.companyId) || !NAMED_IN_ADVERT[j.companyId]) continue
  known.add(j.companyId)
  const [name, industry] = NAMED_IN_ADVERT[j.companyId]
  companies.push({
    id: j.companyId,
    data: {
      name,
      industry,
      description: '',
      mission: '',
      vision: '',
      email: '',
      phone: '',
      website: '',
      social: '',
      size: '',
      founded: '',
      logo: '',
      place: gambiaPlace(j.location),
      operatesIn: [],
      status: 'published',
    },
    more: [
      [
        'About this listing',
        'Named in its job advert on GamHub Jobs, which has no company profile for it.',
      ],
    ],
  })
}

const jobs = ctx.__j.map((j) => {
  const apply = clean(j.applyLink)
  const email = apply.startsWith('mailto:')
    ? decodeURIComponent(apply.slice(7).split('?')[0])
    : ''
  const url = /^https?:\/\//.test(apply) ? apply : ''
  return {
    id: j.id,
    companyRef: j.companyId,
    data: {
      companyId: '',
      title: clean(j.title),
      department: '',
      category: clean(j.category),
      description: clean(j.description),
      responsibilities: '',
      qualifications: clean(j.requirements),
      experience: clean(j.experience),
      skills: [],
      employment: employment(j.type),
      arrangement: /remote/i.test(j.location) ? 'remote' : 'onsite',
      place: gambiaPlace(j.location),
      openTo: 'country',
      eligibleCountries: [],
      relocation: false,
      visa: 'not-said',
      workPermit: '',
      countryRequirements: '',
      pay: {
        kind: 'undisclosed',
        currency: 'GMD',
        period: 'month',
        note: clean(j.salary),
      },
      benefits: clean(j.perks) ? [clean(j.perks)] : [],
      apply: { email, url, instructions: clean(j.applyInfo) },
      deadline: isoDate(j.deadline),
      status: 'published',
      publishedAt: j.postedDate ? Date.parse(`${j.postedDate}T12:00:00Z`) : undefined,
    },
  }
})

// Talent samples: no contact details, photos or links (decided with the owner).
const talent = ctx.__t.map((t) => ({
  id: t.id,
  data: {
    name: clean(t.name),
    photo: '',
    title: clean(t.title),
    category: clean(t.category),
    experience: clean(t.experience),
    availability: clean(t.availability),
    summary: clean(t.summary),
    skills: clean(t.skills)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    workHistory: (t.workHistory || []).map((w) => ({
      role: clean(w.role),
      company: clean(w.company),
      period: clean(w.period),
      description: clean(w.description),
      achievements: (w.achievements || []).map(clean),
    })),
    education: (t.educationHistory || []).map((e) => ({
      degree: clean(e.degree),
      institution: clean(e.institution),
      year: clean(e.year),
      type: ['degree', 'certification', 'course'].includes(e.type) ? e.type : 'other',
    })),
    languages: [],
    portfolio: [t.portfolio?.featured, ...(t.portfolio?.projects || [])]
      .filter(Boolean)
      .map((p) => ({
        title: clean(p.title),
        category: clean(p.category),
        role: clean(p.role),
        description: clean(p.description),
        technologies: (p.technologies || []).map(clean),
        url: '',
      })),
    email: '',
    phone: '',
    link: '',
    jobTypes: employment(t.job_type),
    place: gambiaPlace(t.location),
    preferredCountries: [],
    preferredCities: [],
    relocate: false,
    remote: /remote/i.test(t.location) ? 'only' : 'open',
    pay: clean(t.salary)
      ? { kind: 'undisclosed', currency: 'GMD', period: 'month', note: clean(t.salary) }
      : undefined,
    workEligibility: '',
    interests: '',
    showContact: false,
    status: 'published',
  },
}))

fs.writeFileSync(
  out,
  `${JSON.stringify({ source: 'GamHub Jobs v94', companies, jobs, talent }, null, 1)}\n`,
)
console.log(`companies ${companies.length}, jobs ${jobs.length}, talent ${talent.length}`)
console.log('deadlines', jobs.map((j) => j.data.deadline).join(' '))
console.log('cities', [...new Set(jobs.map((j) => j.data.place.city))].join(' | '))
