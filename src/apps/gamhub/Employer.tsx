/**
 * The Employer Portal (v94's "List Your Company" and "Post a Job", made into
 * a working dashboard): the player's companies and their jobs, each saved as
 * a draft, published, unpublished, edited or deleted, all free.
 */
import { useState } from 'react'
import { isClosed } from '../../recruit/board'
import {
  companyProblems,
  jobProblems,
  listOf,
  MIN_DESCRIPTION,
} from '../../recruit/checks'
import { dialCode } from '../../recruit/countries'
import { placeText } from '../../recruit/describe'
import { payText } from '../../recruit/money'
import {
  createRecord,
  deleteCompany,
  deleteRecord,
  saveRecord,
  type RecordOf,
  type RecruitDoc,
} from '../../recruit/repo'
import { ARRANGEMENTS, blank, EMPLOYMENT } from '../../recruit/schema'
import { companyDescription, jobDescription, requirements } from '../../recruit/writers'
import {
  Area,
  Check,
  Choice,
  Chips,
  ConfirmButton,
  CountryList,
  PayFields,
  PictureField,
  PlaceFields,
  Pills,
  Repeat,
  SaveStatus,
  Text,
} from './fields'
import { Helper } from './Helper'
import {
  ARRANGEMENT_LABELS,
  CATEGORIES,
  EMPLOYMENT_LABELS,
  EXPERIENCE_LEVELS,
  INDUSTRIES,
  payInCountry,
  PERKS,
  primaryButton,
  secondaryButton,
  shortDate,
  SIZES,
} from './labels'
import { SAVE_TEXT, useRecordEditor } from './useRecords'
import { JobCard, Logo } from './views'

type Editing = { type: 'company' | 'job'; id: string } | null

/** When a job was first published: kept once set, so it never moves to the top again. */
function publishedAt(existing: number | undefined, publish: boolean): number | undefined {
  return existing ?? (publish ? Date.now() : undefined)
}

function Status({ published, closed }: { published: boolean; closed?: boolean }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${
        closed
          ? 'bg-slate-200 text-slate-600 ring-slate-300'
          : published
            ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
            : 'bg-amber-50 text-amber-900 ring-amber-200'
      }`}
    >
      {closed ? 'Expired' : published ? 'Published' : 'Draft'}
    </span>
  )
}

export function EmployerPortal({
  records,
  today,
  onChanged,
  onViewJob,
  onViewCompany,
}: {
  records: RecruitDoc[]
  today: string
  onChanged: () => Promise<void> | void
  onViewJob: (key: string) => void
  onViewCompany: (key: string) => void
}) {
  const [editing, setEditing] = useState<Editing>(null)
  const [message, setMessage] = useState<string | null>(null)
  const companies = records.filter(
    (r): r is RecordOf<'company'> => r.content.type === 'company',
  )
  const jobs = records.filter((r): r is RecordOf<'job'> => r.content.type === 'job')

  const editingCompany =
    editing?.type === 'company' ? companies.find((c) => c.id === editing.id) : undefined
  const editingJob =
    editing?.type === 'job' ? jobs.find((j) => j.id === editing.id) : undefined
  if (editingCompany)
    return (
      <CompanyEditor
        key={editingCompany.id}
        record={editingCompany}
        onSaved={() => void onChanged()}
        onClose={() => setEditing(null)}
      />
    )
  if (editingJob)
    return (
      <JobEditor
        key={editingJob.id}
        record={editingJob}
        companies={companies}
        today={today}
        onSaved={() => void onChanged()}
        onClose={() => setEditing(null)}
      />
    )

  const newCompany = async () => {
    const doc = await createRecord(blank('company'))
    await onChanged()
    setEditing({ type: 'company', id: doc.id })
  }
  const newJob = async (companyId: string) => {
    const company = companies.find((c) => c.id === companyId)?.content.data
    const base = blank('job')
    const place = company?.place ?? base.data.place
    const doc = await createRecord({
      ...base,
      data: {
        ...base.data,
        companyId,
        place: { ...place, address: '' },
        pay: payInCountry(base.data.pay, place.country),
        apply: { ...base.data.apply, email: company?.email ?? '' },
        employment: ['full-time'],
      },
    })
    await onChanged()
    setEditing({ type: 'job', id: doc.id })
  }
  const setStatus = async (
    doc: RecordOf<'company'> | RecordOf<'job'>,
    publish: boolean,
  ) => {
    if (doc.content.type === 'company') {
      const problems = companyProblems(doc.content.data)
      if (publish && problems.length) {
        setMessage(`To publish ${doc.title}, add ${listOf(problems)}.`)
        return
      }
      await saveRecord(doc.id, {
        ...doc.content,
        data: { ...doc.content.data, status: publish ? 'published' : 'draft' },
      })
    } else {
      const job = doc as RecordOf<'job'>
      const problems = jobProblems(
        job.content.data,
        companies.some((c) => c.id === job.content.data.companyId),
      )
      if (publish && problems.length) {
        setMessage(`To publish ${doc.title}, add ${listOf(problems)}.`)
        return
      }
      await saveRecord(job.id, {
        ...job.content,
        data: {
          ...job.content.data,
          status: publish ? 'published' : 'draft',
          publishedAt: publishedAt(job.content.data.publishedAt, publish),
        },
      })
    }
    setMessage(
      publish
        ? `${doc.title} is published.`
        : `${doc.title} is unpublished: only you can see it.`,
    )
    await onChanged()
  }

  return (
    <div className="space-y-6" data-testid="gamhub-employer">
      <header className="rounded-xl bg-[#0f1b2d] p-5 text-white">
        <h2 className="text-xl font-bold">Employer Portal</h2>
        <p className="text-sm text-slate-300">
          Register your company and post jobs. Everything is free: no plans, no limits.
          Your records are kept on this computer and shown on this computer's boards.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void newCompany()}
            className="rounded-md bg-[#C89B3C] px-3 py-1.5 text-sm font-semibold text-[#0f1b2d] hover:bg-amber-400"
          >
            + Register a company
          </button>
          {companies.length > 0 && (
            <button
              type="button"
              onClick={() => void newJob(companies[0].id)}
              className="rounded-md bg-white/10 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/20"
            >
              + Post a job
            </button>
          )}
        </div>
      </header>
      {message && (
        <p
          role="status"
          className="rounded-md bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200"
        >
          {message}
        </p>
      )}

      <section className="space-y-2" aria-label="Your companies">
        <h3 className="font-semibold text-slate-900">Your companies</h3>
        {companies.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
            You have not registered a company yet. Register one to post jobs.
          </p>
        ) : (
          <ul className="space-y-2">
            {companies.map((c) => {
              const d = c.content.data
              const count = jobs.filter((j) => j.content.data.companyId === c.id).length
              return (
                <li
                  key={c.id}
                  data-testid="employer-company"
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
                >
                  <Logo name={d.name || 'Company'} picture={d.logo} size="h-10 w-10" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">
                      {d.name || 'Untitled company'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {[
                        d.industry,
                        placeText(d.place),
                        `${count} job${count === 1 ? '' : 's'}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Status published={d.status === 'published'} />
                  <div className="flex flex-wrap gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => setEditing({ type: 'company', id: c.id })}
                      className={secondaryButton}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void newJob(c.id)}
                      className={secondaryButton}
                    >
                      Post a job
                    </button>
                    {d.status === 'published' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onViewCompany(`mine:${c.id}`)}
                          className={secondaryButton}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => void setStatus(c, false)}
                          className={secondaryButton}
                        >
                          Unpublish
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void setStatus(c, true)}
                        className={primaryButton}
                      >
                        Publish
                      </button>
                    )}
                    <ConfirmButton
                      label="Delete"
                      question={
                        count
                          ? `Delete ${d.name || 'this company'} and its ${count} job${count === 1 ? '' : 's'}?`
                          : `Delete ${d.name || 'this company'}?`
                      }
                      onConfirm={async () => {
                        await deleteCompany(c.id)
                        setMessage(`${d.name || 'The company'} was deleted.`)
                        await onChanged()
                      }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2" aria-label="Your jobs">
        <h3 className="font-semibold text-slate-900">Your job postings</h3>
        {jobs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
            No jobs posted yet.
          </p>
        ) : (
          <ul className="space-y-2">
            {jobs.map((j) => {
              const d = j.content.data
              const company = companies.find((c) => c.id === d.companyId)?.content.data
              const published = d.status === 'published'
              return (
                <li
                  key={j.id}
                  data-testid="employer-job"
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-slate-900">
                      {d.title || 'Untitled job'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {[
                        company?.name,
                        placeText(d.place),
                        payText(d.pay),
                        d.deadline ? `closes ${shortDate(d.deadline)}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <Status
                    published={published}
                    closed={published && isClosed(d, today)}
                  />
                  <div className="flex flex-wrap gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => setEditing({ type: 'job', id: j.id })}
                      className={secondaryButton}
                    >
                      Edit
                    </button>
                    {published ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onViewJob(`mine:${j.id}`)}
                          className={secondaryButton}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => void setStatus(j, false)}
                          className={secondaryButton}
                        >
                          Unpublish
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void setStatus(j, true)}
                        className={primaryButton}
                      >
                        Publish
                      </button>
                    )}
                    <ConfirmButton
                      label="Delete"
                      question={`Delete ${d.title || 'this job'}?`}
                      onConfirm={async () => {
                        await deleteRecord(j.id)
                        setMessage(`${d.title || 'The job'} was deleted.`)
                        await onChanged()
                      }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

function EditorHeader({
  title,
  state,
  onClose,
  problems,
  published,
  onPublish,
}: {
  title: string
  state: keyof typeof SAVE_TEXT
  onClose: () => void
  problems: string[]
  published: boolean
  onPublish: (publish: boolean) => void
}) {
  return (
    <div className="sticky top-0 z-10 space-y-2 border-b border-slate-200 bg-slate-50/95 pb-3 backdrop-blur">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-amber-800 hover:underline"
        >
          ← Back to the Employer Portal
        </button>
        <h2 className="flex-1 text-lg font-bold text-slate-900">{title}</h2>
        <SaveStatus text={SAVE_TEXT[state]} state={state} />
        <Status published={published} />
        {published ? (
          <button
            type="button"
            onClick={() => onPublish(false)}
            className={secondaryButton}
          >
            Unpublish
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onPublish(true)}
            disabled={problems.length > 0}
            className={primaryButton}
          >
            Publish
          </button>
        )}
      </div>
      {!published && problems.length > 0 && (
        <p className="text-xs text-slate-600" data-testid="publish-needs">
          To publish, add {listOf(problems)}. Your draft is saved as you type.
        </p>
      )}
    </div>
  )
}

function CompanyEditor({
  record,
  onSaved,
  onClose,
}: {
  record: RecordOf<'company'>
  onSaved: () => void
  onClose: () => void
}) {
  const { data: c, change, state } = useRecordEditor(record, onSaved)
  const problems = companyProblems(c)
  return (
    <div className="space-y-5" data-testid="company-editor">
      <EditorHeader
        title={c.name || 'New company'}
        state={state}
        onClose={onClose}
        problems={problems}
        published={c.status === 'published'}
        onPublish={(p) => change({ status: p ? 'published' : 'draft' })}
      />
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="font-semibold text-slate-900">Company Information</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text
            label="Company Name"
            required
            value={c.name}
            onChange={(name) => change({ name })}
            placeholder="e.g. Trust Bank Gambia"
            max={160}
          />
          <Choice
            label="Industry"
            value={c.industry}
            onChange={(industry) => change({ industry })}
            options={INDUSTRIES}
            empty="Select industry"
          />
        </div>
        <PlaceFields
          place={c.place}
          onChange={(place) => change({ place })}
          required
          address
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Text
            label="Company Email"
            required
            type="email"
            value={c.email}
            onChange={(email) => change({ email })}
            placeholder="hr@yourcompany.com"
            max={200}
          />
          <Text
            label="Phone"
            hint={
              c.place.country && dialCode(c.place.country)
                ? `starts +${dialCode(c.place.country)}`
                : 'with country code'
            }
            type="tel"
            value={c.phone}
            onChange={(phone) => change({ phone })}
            max={40}
          />
          <Text
            label="Company Website"
            value={c.website}
            onChange={(website) => change({ website })}
            placeholder="https://yourcompany.com"
            max={500}
          />
          <Text
            label="Social Media Link"
            hint="optional"
            value={c.social}
            onChange={(social) => change({ social })}
            placeholder="LinkedIn or Facebook page"
            max={500}
          />
          <Choice
            label="Company Size"
            value={c.size}
            onChange={(size) => change({ size })}
            options={SIZES}
            empty="Select size"
          />
          <Text
            label="Founded Year"
            hint="optional"
            value={c.founded}
            onChange={(founded) =>
              change({ founded: founded.replace(/[^\d]/g, '').slice(0, 4) })
            }
            placeholder="e.g. 2019"
          />
        </div>
        <PictureField
          label="Company Logo"
          kind="logo"
          value={c.logo}
          onChange={(logo) => change({ logo })}
        />
      </section>
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <Area
          label="Company Description"
          value={c.description}
          onChange={(description) => change({ description })}
          max={3000}
          rows={6}
        />
        <Helper
          title="Company description: answer a few questions"
          initial={{ name: c.name, industry: c.industry, location: c.place.city }}
          questions={[
            {
              key: 'whatWeDo',
              label: 'What does the company do?',
              placeholder: 'provide mobile banking to small businesses',
            },
            {
              key: 'mission',
              label: 'What is its mission?',
              placeholder: 'make banking simple for everyone',
            },
            {
              key: 'culture',
              label: 'What is it like to work there?',
              placeholder: 'A friendly, fast-moving team.',
            },
            {
              key: 'strengths',
              label: 'Why is it a great place to work? (commas between)',
              placeholder: 'training, flexible hours',
            },
            { key: 'achievements', label: 'Anything you are proud of?', long: true },
          ]}
          build={(a) => companyDescription(a)}
          onUse={(description) => change({ description })}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Area
            label="Mission"
            hint="optional"
            value={c.mission}
            onChange={(mission) => change({ mission })}
            max={1000}
            rows={3}
          />
          <Area
            label="Vision"
            hint="optional"
            value={c.vision}
            onChange={(vision) => change({ vision })}
            max={1000}
            rows={3}
          />
        </div>
      </section>
      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <Repeat
          label="Other places the company works"
          itemName="Location"
          addLabel="Add a location"
          max={40}
          items={c.operatesIn}
          onChange={(operatesIn) => change({ operatesIn })}
          blank={() => ({ country: '', region: '', city: '', address: '' })}
          render={(p, set) => <PlaceFields place={p} onChange={set} />}
        />
      </section>
    </div>
  )
}

function JobEditor({
  record,
  companies,
  today,
  onSaved,
  onClose,
}: {
  record: RecordOf<'job'>
  companies: Array<RecordOf<'company'>>
  today: string
  onSaved: () => void
  onClose: () => void
}) {
  const { data: j, change, state } = useRecordEditor(record, onSaved)
  const company = companies.find((c) => c.id === j.companyId)
  const problems = jobProblems(j, !!company)
  const preview = {
    key: `mine:${record.id}`,
    source: 'mine' as const,
    job: j,
    company: company
      ? {
          key: `mine:${company.id}`,
          source: 'mine' as const,
          company: company.content.data,
          more: [],
          updatedAt: 0,
        }
      : null,
    postedAt: 0,
  }
  return (
    <div className="space-y-5" data-testid="job-editor">
      <EditorHeader
        title={j.title || 'New job'}
        state={state}
        onClose={onClose}
        problems={problems}
        published={j.status === 'published'}
        onPublish={(p) =>
          change({
            status: p ? 'published' : 'draft',
            publishedAt: publishedAt(j.publishedAt, p),
          })
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-5">
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900">The job</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice
                label="Company"
                required
                value={j.companyId}
                onChange={(companyId) => change({ companyId })}
                options={companies.map((c) => ({
                  id: c.id,
                  label: c.content.data.name || 'Untitled company',
                }))}
                empty="Select company"
              />
              <Text
                label="Job Title"
                required
                value={j.title}
                onChange={(title) => change({ title })}
                placeholder="e.g. Marketing Manager"
                max={160}
              />
              <Text
                label="Department"
                hint="optional"
                value={j.department}
                onChange={(department) => change({ department })}
                max={120}
              />
              <Choice
                label="Category"
                value={j.category}
                onChange={(category) => change({ category })}
                options={CATEGORIES}
                empty="Select category"
              />
              <Choice
                label="Experience Required"
                value={j.experience}
                onChange={(experience) => change({ experience })}
                options={EXPERIENCE_LEVELS}
                empty="Select"
              />
              <Text
                label="Application Deadline"
                hint="empty if open until filled"
                type="date"
                value={j.deadline}
                onChange={(deadline) => change({ deadline })}
              />
            </div>
            <Pills
              label="Job Type *"
              options={EMPLOYMENT.map((id) => ({ id, label: EMPLOYMENT_LABELS[id] }))}
              chosen={j.employment}
              onChange={(employment) => change({ employment })}
            />
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900">Where</h3>
            <Pills
              label="Workplace"
              single
              options={ARRANGEMENTS.map((id) => ({ id, label: ARRANGEMENT_LABELS[id] }))}
              chosen={[j.arrangement]}
              onChange={([arrangement]) => change({ arrangement })}
            />
            <PlaceFields
              place={j.place}
              required
              address
              onChange={(place) => change({ place })}
              onCountry={(country) =>
                change((d) => ({ ...d, pay: payInCountry(d.pay, country) }))
              }
            />
            <Pills
              label="Who may apply"
              single
              options={[
                { id: 'country', label: 'People in this country' },
                { id: 'countries', label: 'People in chosen countries' },
                { id: 'worldwide', label: 'People anywhere' },
              ]}
              chosen={[j.openTo]}
              onChange={([openTo]) => change({ openTo })}
            />
            {j.openTo === 'countries' && (
              <CountryList
                label="Eligible applicant countries"
                value={j.eligibleCountries}
                onChange={(eligibleCountries) => change({ eligibleCountries })}
              />
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice
                label="Visa sponsorship"
                value={j.visa}
                onChange={(visa) => change({ visa })}
                options={[
                  { id: 'not-said', label: 'Not stated' },
                  { id: 'yes', label: 'Offered' },
                  { id: 'no', label: 'Not offered' },
                ]}
              />
              <div className="flex items-end pb-2">
                <Check
                  label="Relocation support offered"
                  checked={j.relocation}
                  onChange={(relocation) => change({ relocation })}
                />
              </div>
              <Text
                label="Work permit requirements"
                hint="optional"
                value={j.workPermit}
                onChange={(workPermit) => change({ workPermit })}
                max={500}
              />
            </div>
            <Area
              label="Country-specific application requirements"
              hint="optional"
              value={j.countryRequirements}
              onChange={(countryRequirements) => change({ countryRequirements })}
              max={1000}
              rows={2}
            />
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900">Description</h3>
            <Area
              label="Job Description"
              required
              hint={`min ${MIN_DESCRIPTION} characters`}
              value={j.description}
              onChange={(description) => change({ description })}
              max={5000}
              rows={7}
            />
            <Helper
              title="Job description: answer a few questions"
              initial={{
                employment: EMPLOYMENT_LABELS[j.employment[0] ?? 'full-time'],
                department: j.department,
                environment: j.arrangement === 'onsite' ? 'on-site' : j.arrangement,
              }}
              questions={[
                {
                  key: 'purpose',
                  label: 'What will this person do, in one line?',
                  placeholder: 'grow our customer base in the region',
                  long: true,
                },
                { key: 'department', label: 'Which team?' },
                { key: 'manager', label: 'Reporting to', placeholder: 'Head of Sales' },
                {
                  key: 'environment',
                  label: 'Work environment',
                  options: ['on-site', 'hybrid', 'remote'],
                },
                { key: 'employment', label: 'Employment type' },
                {
                  key: 'schedule',
                  label: 'Schedule',
                  placeholder: 'Monday to Friday, 9–5',
                },
                {
                  key: 'responsibilities',
                  label: 'Key responsibilities (commas between)',
                  long: true,
                },
                { key: 'tasks', label: 'A typical day involves…', long: true },
                { key: 'growth', label: 'Growth opportunities' },
                { key: 'whyJoin', label: 'Why join?' },
                { key: 'additional', label: 'Anything else', long: true },
              ]}
              build={(a) => jobDescription(a as Parameters<typeof jobDescription>[0])}
              onUse={(description) => change({ description })}
            />
            <Area
              label="Responsibilities"
              hint="optional"
              value={j.responsibilities}
              onChange={(responsibilities) => change({ responsibilities })}
              max={3000}
              rows={4}
            />
            <Area
              label="Requirements"
              hint="qualifications, skills, experience"
              value={j.qualifications}
              onChange={(qualifications) => change({ qualifications })}
              max={3000}
              rows={5}
            />
            <Helper
              title="Requirements: answer a few questions"
              questions={[
                {
                  key: 'education',
                  label: 'Minimum education',
                  placeholder: "Bachelor's degree in Accounting",
                },
                { key: 'experience', label: 'Experience', placeholder: '3+ years' },
                { key: 'qualifications', label: 'Qualifications' },
                { key: 'technical', label: 'Technical skills (commas between)' },
                { key: 'soft', label: 'Soft skills (commas between)' },
                { key: 'certs', label: 'Certifications' },
                {
                  key: 'languages',
                  label: 'Languages',
                  placeholder: 'English and French',
                },
                { key: 'nice', label: 'Nice to have' },
                { key: 'physical', label: 'Physical requirements' },
                { key: 'other', label: 'Other' },
              ]}
              build={(a) => requirements(a)}
              onUse={(qualifications) => change({ qualifications })}
            />
            <Chips
              label="Skills"
              value={j.skills}
              onChange={(skills) => change({ skills })}
              placeholder="Type a skill and press Enter"
            />
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900">Pay and benefits</h3>
            <PayFields pay={j.pay} onChange={(pay) => change({ pay })} />
            <Pills
              label="Perks & Benefits"
              options={PERKS.map((p) => ({ id: p, label: p }))}
              chosen={j.benefits.filter((b) => PERKS.includes(b))}
              onChange={(chosen) =>
                change({
                  benefits: [...chosen, ...j.benefits.filter((b) => !PERKS.includes(b))],
                })
              }
            />
            <Chips
              label="Other benefits"
              value={j.benefits.filter((b) => !PERKS.includes(b))}
              onChange={(other) =>
                change({
                  benefits: [...j.benefits.filter((b) => PERKS.includes(b)), ...other],
                })
              }
              placeholder="e.g. Childcare support"
              max={20}
            />
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h3 className="font-semibold text-slate-900">How to Apply</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Text
                label="Application email"
                type="email"
                value={j.apply.email}
                onChange={(email) => change({ apply: { ...j.apply, email } })}
                max={200}
              />
              <Text
                label="Application link"
                type="url"
                value={j.apply.url}
                onChange={(url) => change({ apply: { ...j.apply, url } })}
                placeholder="https://"
                max={1000}
              />
            </div>
            <Area
              label="Instructions"
              hint="documents to send, subject line…"
              value={j.apply.instructions}
              onChange={(instructions) => change({ apply: { ...j.apply, instructions } })}
              max={1500}
              rows={3}
            />
          </section>
        </div>
        <aside className="space-y-2" aria-label="Preview">
          <p className="text-sm font-semibold text-slate-700">Your listing</p>
          <ul>
            <JobCard entry={preview} today={today} onOpen={() => undefined} />
          </ul>
          <p className="text-xs text-slate-500">
            This is how the job appears on the Job Search board once published.
          </p>
        </aside>
      </div>
    </div>
  )
}
