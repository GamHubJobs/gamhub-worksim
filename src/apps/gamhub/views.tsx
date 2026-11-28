/** GamHub Jobs' cards and pages: jobs, companies and talent, as on the boards. */
import type { BoardCompany, BoardJob, BoardTalent } from '../../recruit/board'
import { isClosed } from '../../recruit/board'
import { countryName } from '../../recruit/countries'
import { placeText } from '../../recruit/describe'
import { payText } from '../../recruit/money'
import {
  ARRANGEMENT_LABELS,
  EMPLOYMENT_LABELS,
  initials,
  REMOTE_LABELS,
  secondaryButton,
  primaryButton,
  shortDate,
  webLink,
} from './labels'

export function Logo({
  name,
  picture,
  round,
  size = 'h-12 w-12',
}: {
  name: string
  picture: string
  round?: boolean
  size?: string
}) {
  if (picture)
    return (
      <img
        src={picture}
        alt=""
        className={`${size} shrink-0 bg-white object-contain ring-1 ring-slate-200 ${round ? 'rounded-full object-cover' : 'rounded-lg'}`}
      />
    )
  return (
    <span
      aria-hidden
      className={`${size} flex shrink-0 items-center justify-center bg-[#0f1b2d] text-sm font-bold text-[#C89B3C] ring-1 ring-[#C89B3C]/50 ${round ? 'rounded-full' : 'rounded-lg'}`}
    >
      {initials(name)}
    </span>
  )
}

function Tag({
  children,
  tone = 'slate',
}: {
  children: React.ReactNode
  tone?: 'slate' | 'gold' | 'green' | 'grey' | 'blue'
}) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 ring-slate-200',
    gold: 'bg-amber-50 text-amber-900 ring-amber-200',
    green: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    grey: 'bg-slate-200 text-slate-600 ring-slate-300',
    blue: 'bg-sky-50 text-sky-800 ring-sky-200',
  }
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function SourceTag({ source }: { source: 'mine' | 'gamhub' }) {
  return source === 'gamhub' ? (
    <Tag tone="gold">GamHub Jobs listing</Tag>
  ) : (
    <Tag tone="blue">Posted in WorkSim</Tag>
  )
}

function openToText(j: BoardJob['job']): string {
  if (j.openTo === 'worldwide') return 'Open to applicants worldwide'
  if (j.openTo === 'countries') {
    const names = [j.place.country, ...j.eligibleCountries]
      .filter((c, i, all) => c && all.indexOf(c) === i)
      .map(countryName)
    return `Open to applicants in ${names.join(', ')}`
  }
  return j.place.country ? `Applicants in ${countryName(j.place.country)}` : ''
}

export function JobCard({
  entry,
  today,
  onOpen,
}: {
  entry: BoardJob
  today: string
  onOpen: () => void
}) {
  const { job: j, company } = entry
  const closed = isClosed(j, today)
  const name = company?.company.name || 'Employer not named'
  return (
    <li
      data-testid="gamhub-job-card"
      data-key={entry.key}
      className={`rounded-xl border bg-white p-4 shadow-sm ${closed ? 'border-slate-200 opacity-75' : 'border-slate-200 hover:border-amber-400'}`}
    >
      <div className="flex gap-3">
        <Logo name={name} picture={company?.company.logo ?? ''} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">
            <button
              type="button"
              onClick={onOpen}
              className="text-left hover:text-amber-800 hover:underline"
            >
              {j.title}
            </button>
          </h3>
          <p className="text-sm text-slate-700">{name}</p>
          <p className="text-xs text-slate-500">
            {[
              placeText(j.place) || (j.arrangement === 'remote' ? 'Remote' : ''),
              ARRANGEMENT_LABELS[j.arrangement],
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {j.employment.map((e) => (
              <Tag key={e}>{EMPLOYMENT_LABELS[e]}</Tag>
            ))}
            {j.pay.kind !== 'undisclosed' || j.pay.note ? (
              <Tag tone="green">{payText(j.pay)}</Tag>
            ) : null}
            {j.arrangement === 'remote' && j.openTo !== 'country' && (
              <Tag tone="blue">International remote</Tag>
            )}
            {j.visa === 'yes' && <Tag tone="blue">Visa sponsorship</Tag>}
            {closed ? (
              <Tag tone="grey">Job Expired</Tag>
            ) : j.deadline ? (
              <Tag>Closes {shortDate(j.deadline)}</Tag>
            ) : null}
            <SourceTag source={entry.source} />
          </div>
        </div>
      </div>
    </li>
  )
}

function Section({ title, text }: { title: string; text: string }) {
  if (!text.trim()) return null
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  const bullets = lines.length > 1 && lines.every((l) => /^\s*[•\-–*]/.test(l))
  return (
    <section className="space-y-1">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-[#0f1b2d]">
        {title}
      </h3>
      {bullets ? (
        <ul className="list-disc space-y-0.5 pl-5 text-sm text-slate-800">
          {lines.map((l, i) => (
            <li key={i}>{l.replace(/^\s*[•\-–*]\s*/, '')}</li>
          ))}
        </ul>
      ) : (
        lines.map((l, i) => (
          <p key={i} className="text-sm leading-relaxed text-slate-800">
            {l}
          </p>
        ))
      )}
    </section>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  if (!value.trim()) return null
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </dt>
      <dd className="text-sm text-slate-900">{value}</dd>
    </div>
  )
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-amber-800 underline hover:text-amber-900"
    >
      {children}
    </a>
  )
}

export function JobPage({
  entry,
  today,
  onBack,
  onCompany,
  onLetter,
}: {
  entry: BoardJob
  today: string
  onBack: () => void
  onCompany?: () => void
  onLetter: () => void
}) {
  const { job: j, company } = entry
  const closed = isClosed(j, today)
  const name = company?.company.name || 'Employer not named'
  const email = j.apply.email.trim()
  const url = webLink(j.apply.url)
  return (
    <article className="space-y-4" data-testid="gamhub-job-page">
      <button
        type="button"
        onClick={onBack}
        className="text-sm text-amber-800 hover:underline"
      >
        ← Back to jobs
      </button>
      <header className="flex gap-4 rounded-xl bg-[#0f1b2d] p-5 text-white">
        <Logo name={name} picture={company?.company.logo ?? ''} size="h-16 w-16" />
        <div className="min-w-0 space-y-1">
          <h2 className="text-xl font-bold">{j.title}</h2>
          <p className="text-[#C89B3C]">
            {onCompany && company ? (
              <button type="button" onClick={onCompany} className="hover:underline">
                {name}
              </button>
            ) : (
              name
            )}
          </p>
          <p className="text-sm text-slate-300">
            {[
              placeText(j.place),
              ARRANGEMENT_LABELS[j.arrangement],
              j.employment.map((e) => EMPLOYMENT_LABELS[e]).join(', '),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {closed && <Tag tone="grey">Job Expired</Tag>}
            <SourceTag source={entry.source} />
          </div>
        </div>
      </header>

      <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <Fact label="Salary" value={payText(j.pay)} />
        <Fact
          label="Deadline"
          value={j.deadline ? shortDate(j.deadline) : 'Open until filled'}
        />
        <Fact label="Experience" value={j.experience} />
        <Fact label="Category" value={j.category} />
        <Fact label="Department" value={j.department} />
        <Fact label="Who may apply" value={openToText(j)} />
        <Fact
          label="Relocation"
          value={j.relocation ? 'Relocation support offered' : ''}
        />
        <Fact
          label="Visa sponsorship"
          value={j.visa === 'yes' ? 'Offered' : j.visa === 'no' ? 'Not offered' : ''}
        />
        <Fact label="Work permit" value={j.workPermit} />
      </dl>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <Section title="Job Description" text={j.description} />
        <Section title="Responsibilities" text={j.responsibilities} />
        <Section title="Requirements" text={j.qualifications} />
        {j.skills.length > 0 && <Section title="Skills" text={j.skills.join(', ')} />}
        {j.benefits.length > 0 && (
          <Section title="Perks & Benefits" text={j.benefits.join(', ')} />
        )}
        <Section title="Country-specific requirements" text={j.countryRequirements} />
        <Section title="How to Apply" text={j.apply.instructions} />
        <div className="flex flex-wrap gap-2">
          {!closed && email && (
            <a
              href={`mailto:${email}?subject=${encodeURIComponent(`Application – ${j.title}`)}`}
              className={primaryButton}
            >
              Apply by email
            </a>
          )}
          {!closed && url && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={primaryButton}
            >
              Apply Now ↗
            </a>
          )}
          <button type="button" onClick={onLetter} className={secondaryButton}>
            Write a cover letter for this job
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Applying happens outside WorkSim, on the employer's own email or website.
          WorkSim never sends anything for you.
        </p>
      </div>
    </article>
  )
}

export function CompanyCard({
  entry,
  jobs,
  onOpen,
}: {
  entry: BoardCompany
  jobs: number
  onOpen: () => void
}) {
  const c = entry.company
  return (
    <li
      data-testid="gamhub-company-card"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-amber-400"
    >
      <div className="flex gap-3">
        <Logo name={c.name} picture={c.logo} />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">
            <button
              type="button"
              onClick={onOpen}
              className="text-left hover:text-amber-800 hover:underline"
            >
              {c.name}
            </button>
          </h3>
          <p className="text-sm text-slate-700">{c.industry}</p>
          <p className="text-xs text-slate-500">{placeText(c.place)}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Tag tone="green">
              {jobs} open job{jobs === 1 ? '' : 's'}
            </Tag>
            <SourceTag source={entry.source} />
          </div>
        </div>
      </div>
    </li>
  )
}

export function CompanyPage({
  entry,
  jobs,
  today,
  onBack,
  onJob,
}: {
  entry: BoardCompany
  jobs: BoardJob[]
  today: string
  onBack: () => void
  onJob: (key: string) => void
}) {
  const c = entry.company
  const site = webLink(c.website)
  const social = webLink(c.social)
  return (
    <article className="space-y-4" data-testid="gamhub-company-page">
      <button
        type="button"
        onClick={onBack}
        className="text-sm text-amber-800 hover:underline"
      >
        ← Back to companies
      </button>
      <header className="flex gap-4 rounded-xl bg-[#0f1b2d] p-5 text-white">
        <Logo name={c.name} picture={c.logo} size="h-16 w-16" />
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{c.name}</h2>
          <p className="text-[#C89B3C]">{c.industry}</p>
          <p className="text-sm text-slate-300">{placeText(c.place)}</p>
          <SourceTag source={entry.source} />
        </div>
      </header>
      <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <Fact label="Company size" value={c.size} />
        <Fact label="Founded" value={c.founded} />
        <Fact label="Email" value={c.email} />
        <Fact label="Phone" value={c.phone} />
        <Fact label="Also works in" value={c.operatesIn.map(placeText).join('; ')} />
      </dl>
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <Section title="About" text={c.description} />
        <Section title="Mission" text={c.mission} />
        <Section title="Vision" text={c.vision} />
        {entry.more.map(([title, text]) => (
          <Section key={title} title={title} text={text} />
        ))}
        <p className="flex flex-wrap gap-4 text-sm">
          {site && <ExternalLink href={site}>Website ↗</ExternalLink>}
          {social && <ExternalLink href={social}>Social media ↗</ExternalLink>}
        </p>
      </div>
      <section className="space-y-2">
        <h3 className="font-semibold text-slate-900">Jobs at {c.name}</h3>
        {jobs.length === 0 ? (
          <p className="text-sm text-slate-600">No open jobs right now.</p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {jobs.map((j) => (
              <JobCard key={j.key} entry={j} today={today} onOpen={() => onJob(j.key)} />
            ))}
          </ul>
        )}
      </section>
    </article>
  )
}

export function TalentCard({
  entry,
  onOpen,
}: {
  entry: BoardTalent
  onOpen: () => void
}) {
  const t = entry.talent
  return (
    <li
      data-testid="gamhub-talent-card"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-amber-400"
    >
      <div className="flex gap-3">
        <Logo name={t.name} picture={t.photo} round />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-slate-900">
            <button
              type="button"
              onClick={onOpen}
              className="text-left hover:text-amber-800 hover:underline"
            >
              {t.name}
            </button>
          </h3>
          <p className="text-sm text-slate-700">{t.title}</p>
          <p className="text-xs text-slate-500">
            {[placeText(t.place), t.experience].filter(Boolean).join(' · ')}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {t.availability && <Tag tone="green">{t.availability}</Tag>}
            {t.relocate && <Tag tone="blue">Willing to relocate</Tag>}
            {t.skills.slice(0, 3).map((s) => (
              <Tag key={s}>{s}</Tag>
            ))}
            <SourceTag source={entry.source} />
          </div>
        </div>
      </div>
    </li>
  )
}

export function TalentPage({
  entry,
  onBack,
}: {
  entry: BoardTalent
  onBack: () => void
}) {
  const t = entry.talent
  const link = t.showContact ? webLink(t.link) : null
  return (
    <article className="space-y-4" data-testid="gamhub-talent-page">
      <button
        type="button"
        onClick={onBack}
        className="text-sm text-amber-800 hover:underline"
      >
        ← Back to the Talent Board
      </button>
      <header className="flex gap-4 rounded-xl bg-[#0f1b2d] p-5 text-white">
        <Logo name={t.name} picture={t.photo} round size="h-20 w-20" />
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{t.name}</h2>
          <p className="text-[#C89B3C]">{t.title}</p>
          <p className="text-sm text-slate-300">
            {[placeText(t.place), t.category, t.experience].filter(Boolean).join(' · ')}
          </p>
          <SourceTag source={entry.source} />
        </div>
      </header>
      <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <Fact label="Availability" value={t.availability} />
        <Fact
          label="Job types"
          value={t.jobTypes.map((e) => EMPLOYMENT_LABELS[e]).join(', ')}
        />
        <Fact label="Remote work" value={REMOTE_LABELS[t.remote]} />
        <Fact label="Willing to relocate" value={t.relocate ? 'Yes' : ''} />
        <Fact
          label="Would like to work in"
          value={[...t.preferredCountries.map(countryName), ...t.preferredCities].join(
            ', ',
          )}
        />
        <Fact label="Salary expectation" value={t.pay ? payText(t.pay) : ''} />
        <Fact label="Work eligibility" value={t.workEligibility} />
        {t.showContact && <Fact label="Email" value={t.email} />}
        {t.showContact && <Fact label="Phone" value={t.phone} />}
      </dl>
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <Section title="Professional Profile" text={t.summary} />
        {t.skills.length > 0 && <Section title="Key Skills" text={t.skills.join(', ')} />}
        {t.workHistory.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[#0f1b2d]">
              Experience
            </h3>
            {t.workHistory.map((w, i) => (
              <div key={i}>
                <p className="font-medium text-slate-900">
                  {w.role}
                  {w.company && (
                    <span className="font-normal text-slate-700">, {w.company}</span>
                  )}
                  {w.period && (
                    <span className="ml-2 text-xs text-slate-500">{w.period}</span>
                  )}
                </p>
                {w.description && (
                  <p className="text-sm text-slate-800">{w.description}</p>
                )}
                {w.achievements.length > 0 && (
                  <ul className="list-disc pl-5 text-sm text-slate-800">
                    {w.achievements.map((a, k) => (
                      <li key={k}>{a}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </section>
        )}
        {t.education.length > 0 && (
          <section className="space-y-1">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[#0f1b2d]">
              Education
            </h3>
            {t.education.map((e, i) => (
              <p key={i} className="text-sm text-slate-800">
                <span className="font-medium">{e.degree}</span>
                {e.institution && `, ${e.institution}`}
                {e.year && <span className="ml-2 text-xs text-slate-500">{e.year}</span>}
              </p>
            ))}
          </section>
        )}
        {t.languages.length > 0 && (
          <Section
            title="Languages"
            text={t.languages
              .map((l) => (l.level ? `${l.lang} (${l.level})` : l.lang))
              .join(', ')}
          />
        )}
        {t.portfolio.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[#0f1b2d]">
              Portfolio
            </h3>
            {t.portfolio.map((p, i) => {
              const href = webLink(p.url)
              return (
                <div key={i} className="rounded-lg bg-slate-50 p-3">
                  <p className="font-medium text-slate-900">{p.title}</p>
                  <p className="text-xs text-slate-500">
                    {[p.category, p.role].filter(Boolean).join(' · ')}
                  </p>
                  {p.description && (
                    <p className="text-sm text-slate-800">{p.description}</p>
                  )}
                  {p.technologies.length > 0 && (
                    <p className="text-xs text-slate-600">{p.technologies.join(', ')}</p>
                  )}
                  {href && <ExternalLink href={href}>View project ↗</ExternalLink>}
                </div>
              )
            })}
          </section>
        )}
        {link && <ExternalLink href={link}>LinkedIn / portfolio ↗</ExternalLink>}
        {entry.source === 'gamhub' && (
          <p className="text-xs text-slate-500">
            A sample profile from GamHub Jobs. Its contact details are not shown in
            WorkSim.
          </p>
        )}
        {entry.source === 'mine' && !t.showContact && (
          <p className="text-xs text-slate-500">
            Contact details are not shown on this profile.
          </p>
        )}
      </div>
    </article>
  )
}
