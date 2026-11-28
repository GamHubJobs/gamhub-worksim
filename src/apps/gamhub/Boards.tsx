/** GamHub Jobs' three boards: Job Search, Companies and the Talent Board. */
import { useMemo, useState } from 'react'
import {
  choices,
  countriesIn,
  filterCompanies,
  filterJobs,
  filterTalent,
  isClosed,
  NO_JOB_FILTER,
  NO_TALENT_FILTER,
  page,
  type Boards,
  type JobFilter,
  type TalentFilter,
} from '../../recruit/board'
import { allCountries } from '../../recruit/countries'
import { allCurrencies, PERIODS } from '../../recruit/money'
import { EMPLOYMENT } from '../../recruit/schema'
import {
  ARRANGEMENT_LABELS,
  EMPLOYMENT_LABELS,
  inputClass,
  REMOTE_LABELS,
} from './labels'
import { CompanyCard, JobCard, TalentCard } from './views'

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      {children}
    </label>
  )
}

function Pager({
  at,
  pages,
  onPage,
}: {
  at: number
  pages: number
  onPage: (n: number) => void
}) {
  if (pages <= 1) return null
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-center gap-2 pt-2 text-sm"
    >
      <button
        type="button"
        disabled={at <= 1}
        onClick={() => onPage(at - 1)}
        className="rounded-md px-3 py-1 ring-1 ring-slate-300 disabled:opacity-40"
      >
        ← Previous
      </button>
      <span className="text-slate-600">
        Page {at} of {pages}
      </span>
      <button
        type="button"
        disabled={at >= pages}
        onClick={() => onPage(at + 1)}
        className="rounded-md px-3 py-1 ring-1 ring-slate-300 disabled:opacity-40"
      >
        Next →
      </button>
    </nav>
  )
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-600">
      {children}
    </p>
  )
}

export function JobsBoard({
  boards,
  today,
  homeCountry,
  onOpen,
}: {
  boards: Boards
  today: string
  /** Where the player lives (from their talent profile), to offer "open to me". */
  homeCountry: string
  onOpen: (key: string) => void
}) {
  const [f, setF] = useState<JobFilter>(NO_JOB_FILTER)
  const [at, setAt] = useState(1)
  const set = (patch: Partial<JobFilter>) => {
    setF((x) => ({ ...x, ...patch }))
    setAt(1)
  }
  const found = useMemo(() => filterJobs(boards.jobs, f, today), [boards.jobs, f, today])
  const shown = page(found, at)
  const open = boards.jobs.filter((j) => !isClosed(j.job, today))
  const countries = countriesIn(boards.jobs.map((j) => j.job.place.country))
  const categories = choices(boards.jobs.map((j) => j.job.category))
  // Currencies used on the board first, then every other one (a search in a
  // currency nobody pays in yet simply finds nothing).
  const used = choices(
    boards.jobs.filter((j) => j.job.pay.kind === 'range').map((j) => j.job.pay.currency),
  )
  const currencies = [...used, ...allCurrencies().filter((c) => !used.includes(c))]

  return (
    <div className="space-y-4" data-testid="gamhub-jobs-board">
      <div className="rounded-xl bg-[#0f1b2d] p-4 text-white">
        <h2 className="text-lg font-bold">Find your next job</h2>
        <p className="text-sm text-slate-300">
          {open.length} open job{open.length === 1 ? '' : 's'} from GamHub Jobs and from
          employers in WorkSim.
        </p>
        <input
          aria-label="Search jobs"
          placeholder="Job title, skill or company"
          value={f.text}
          onChange={(e) => set({ text: e.target.value })}
          className="mt-3 w-full rounded-md border-0 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <aside
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
          aria-label="Job filters"
        >
          <Filter label="Country">
            <select
              value={f.country}
              onChange={(e) => set({ country: e.target.value })}
              className={inputClass}
            >
              <option value="">Any country</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Region, state or city">
            <input
              value={f.place}
              onChange={(e) => set({ place: e.target.value })}
              className={inputClass}
              placeholder="e.g. Kanifing, Lagos"
            />
          </Filter>
          <Filter label="Open to applicants from">
            <select
              value={f.openToMe}
              onChange={(e) => set({ openToMe: e.target.value })}
              className={inputClass}
            >
              <option value="">Anywhere</option>
              {allCountries().map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                  {c.code === homeCountry ? ' (where I live)' : ''}
                </option>
              ))}
            </select>
          </Filter>
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={f.internationalRemote}
              onChange={(e) => set({ internationalRemote: e.target.checked })}
              className="h-4 w-4 accent-amber-600"
            />
            International remote only
          </label>
          <Filter label="Workplace">
            <select
              value={f.arrangement}
              onChange={(e) =>
                set({ arrangement: e.target.value as JobFilter['arrangement'] })
              }
              className={inputClass}
            >
              <option value="">Any</option>
              {Object.entries(ARRANGEMENT_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Job type">
            <select
              value={f.employment}
              onChange={(e) =>
                set({ employment: e.target.value as JobFilter['employment'] })
              }
              className={inputClass}
            >
              <option value="">Any</option>
              {EMPLOYMENT.map((id) => (
                <option key={id} value={id}>
                  {EMPLOYMENT_LABELS[id]}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Category">
            <select
              value={f.category}
              onChange={(e) => set({ category: e.target.value })}
              className={inputClass}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Salary currency">
            <select
              value={f.currency}
              onChange={(e) =>
                set({ currency: e.target.value, minPay: e.target.value ? f.minPay : 0 })
              }
              className={inputClass}
            >
              <option value="">Any currency</option>
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Filter>
          {f.currency && (
            <div className="grid grid-cols-2 gap-2">
              <Filter label={`At least (${f.currency})`}>
                <input
                  inputMode="numeric"
                  value={f.minPay || ''}
                  onChange={(e) =>
                    set({
                      minPay: Math.max(
                        0,
                        Number(e.target.value.replace(/[^\d.]/g, '')) || 0,
                      ),
                    })
                  }
                  className={inputClass}
                />
              </Filter>
              <Filter label="Per">
                <select
                  value={f.period}
                  onChange={(e) => set({ period: e.target.value as JobFilter['period'] })}
                  className={inputClass}
                >
                  {PERIODS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.per}
                    </option>
                  ))}
                </select>
              </Filter>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={f.includeClosed}
              onChange={(e) => set({ includeClosed: e.target.checked })}
              className="h-4 w-4 accent-amber-600"
            />
            Show expired jobs
          </label>
          <button
            type="button"
            onClick={() => set(NO_JOB_FILTER)}
            className="text-sm text-amber-800 hover:underline"
          >
            Clear filters
          </button>
          <p className="text-xs text-slate-500">
            Salaries are compared only in their own currency; nothing is converted.
          </p>
        </aside>
        <section className="space-y-3" aria-label="Jobs">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm text-slate-700" data-testid="gamhub-job-count">
              {found.length} job{found.length === 1 ? '' : 's'}
            </p>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-slate-600">Sort by</span>
              <select
                value={f.sort}
                onChange={(e) => set({ sort: e.target.value as JobFilter['sort'] })}
                className="rounded-md border border-slate-300 px-2 py-1 text-sm"
              >
                <option value="newest">Newest</option>
                <option value="deadline">Closing soonest</option>
                <option value="pay">Highest salary</option>
                <option value="title">Job title (A–Z)</option>
              </select>
            </label>
          </div>
          {shown.items.length === 0 ? (
            <Empty>No jobs match these filters. Try clearing some of them.</Empty>
          ) : (
            <ul className="grid gap-3 xl:grid-cols-2">
              {shown.items.map((j) => (
                <JobCard
                  key={j.key}
                  entry={j}
                  today={today}
                  onOpen={() => onOpen(j.key)}
                />
              ))}
            </ul>
          )}
          <Pager at={Math.min(at, shown.pages)} pages={shown.pages} onPage={setAt} />
        </section>
      </div>
    </div>
  )
}

export function CompaniesBoard({
  boards,
  today,
  onOpen,
}: {
  boards: Boards
  today: string
  onOpen: (key: string) => void
}) {
  const [text, setText] = useState('')
  const [industry, setIndustry] = useState('')
  const [country, setCountry] = useState('')
  const [at, setAt] = useState(1)
  const found = filterCompanies(boards.companies, text, industry, country)
  const shown = page(found, at)
  const openJobs = (key: string) =>
    boards.jobs.filter((j) => j.company?.key === key && !isClosed(j.job, today)).length
  return (
    <div className="space-y-4" data-testid="gamhub-companies-board">
      <div className="rounded-xl bg-[#0f1b2d] p-4 text-white">
        <h2 className="text-lg font-bold">Companies</h2>
        <p className="text-sm text-slate-300">
          Employers hiring through GamHub Jobs and in WorkSim.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <input
            aria-label="Search companies"
            placeholder="Company name or industry"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setAt(1)
            }}
            className="rounded-md bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400"
          />
          <select
            aria-label="Industry"
            value={industry}
            onChange={(e) => {
              setIndustry(e.target.value)
              setAt(1)
            }}
            className="rounded-md bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400"
          >
            <option value="">All industries</option>
            {choices(boards.companies.map((c) => c.company.industry)).map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
          <select
            aria-label="Country"
            value={country}
            onChange={(e) => {
              setCountry(e.target.value)
              setAt(1)
            }}
            className="rounded-md bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400"
          >
            <option value="">Any country</option>
            {countriesIn(
              boards.companies.flatMap((c) => [
                c.company.place.country,
                ...c.company.operatesIn.map((p) => p.country),
              ]),
            ).map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      {shown.items.length === 0 ? (
        <Empty>No companies match.</Empty>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
          {shown.items.map((c) => (
            <CompanyCard
              key={c.key}
              entry={c}
              jobs={openJobs(c.key)}
              onOpen={() => onOpen(c.key)}
            />
          ))}
        </ul>
      )}
      <Pager at={Math.min(at, shown.pages)} pages={shown.pages} onPage={setAt} />
    </div>
  )
}

export function TalentBoard({
  boards,
  onOpen,
  onPost,
}: {
  boards: Boards
  onOpen: (key: string) => void
  onPost: () => void
}) {
  const [f, setF] = useState<TalentFilter>(NO_TALENT_FILTER)
  const [at, setAt] = useState(1)
  const set = (patch: Partial<TalentFilter>) => {
    setF((x) => ({ ...x, ...patch }))
    setAt(1)
  }
  const found = filterTalent(boards.talent, f)
  const shown = page(found, at)
  return (
    <div className="space-y-4" data-testid="gamhub-talent-board">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl bg-[#0f1b2d] p-4 text-white">
        <div>
          <h2 className="text-lg font-bold">Talent Board</h2>
          <p className="text-sm text-slate-300">
            Professionals open to new opportunities.
          </p>
        </div>
        <button
          type="button"
          onClick={onPost}
          className="rounded-md bg-[#C89B3C] px-3 py-1.5 text-sm font-semibold text-[#0f1b2d] hover:bg-amber-400"
        >
          🌟 Post My Profile
        </button>
        <input
          aria-label="Search talent"
          placeholder="Name, title or skill"
          value={f.text}
          onChange={(e) => set({ text: e.target.value })}
          className="w-full rounded-md bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <aside
          className="space-y-3 rounded-xl border border-slate-200 bg-white p-4"
          aria-label="Talent filters"
        >
          <Filter label="Category">
            <select
              value={f.category}
              onChange={(e) => set({ category: e.target.value })}
              className={inputClass}
            >
              <option value="">All categories</option>
              {choices(boards.talent.map((t) => t.talent.category)).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Lives in">
            <select
              value={f.country}
              onChange={(e) => set({ country: e.target.value })}
              className={inputClass}
            >
              <option value="">Any country</option>
              {countriesIn(boards.talent.map((t) => t.talent.place.country)).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Region or city">
            <input
              value={f.place}
              onChange={(e) => set({ place: e.target.value })}
              className={inputClass}
            />
          </Filter>
          <Filter label="Wants to work in">
            <select
              value={f.wantsCountry}
              onChange={(e) => set({ wantsCountry: e.target.value })}
              className={inputClass}
            >
              <option value="">Any country</option>
              {allCountries().map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Remote work">
            <select
              value={f.remote}
              onChange={(e) => set({ remote: e.target.value as TalentFilter['remote'] })}
              className={inputClass}
            >
              <option value="">Any</option>
              {Object.entries(REMOTE_LABELS).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </Filter>
          <Filter label="Availability">
            <select
              value={f.availability}
              onChange={(e) => set({ availability: e.target.value })}
              className={inputClass}
            >
              <option value="">Any</option>
              {choices(boards.talent.map((t) => t.talent.availability)).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Filter>
          <label className="flex items-center gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={f.willingToRelocate}
              onChange={(e) => set({ willingToRelocate: e.target.checked })}
              className="h-4 w-4 accent-amber-600"
            />
            Willing to relocate
          </label>
          <button
            type="button"
            onClick={() => set(NO_TALENT_FILTER)}
            className="text-sm text-amber-800 hover:underline"
          >
            Clear filters
          </button>
        </aside>
        <section className="space-y-3" aria-label="Talent">
          <p className="text-sm text-slate-700">
            {found.length} profile{found.length === 1 ? '' : 's'}
          </p>
          {shown.items.length === 0 ? (
            <Empty>No profiles match these filters.</Empty>
          ) : (
            <ul className="grid gap-3 xl:grid-cols-2">
              {shown.items.map((t) => (
                <TalentCard key={t.key} entry={t} onOpen={() => onOpen(t.key)} />
              ))}
            </ul>
          )}
          <Pager at={Math.min(at, shown.pages)} pages={shown.pages} onPage={setAt} />
        </section>
      </div>
    </div>
  )
}
