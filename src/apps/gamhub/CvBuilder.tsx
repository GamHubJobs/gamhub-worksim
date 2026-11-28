/**
 * GamHub Jobs' CV Builder: the player's CV versions (one per kind of job,
 * company or country), each edited in v94's six steps (Personal, Skills,
 * Experience, Education, Projects, Contact) plus Layout, with a live
 * preview, a PDF made on this computer, and printing from the browser.
 * Free and unlimited, with no share-to-unlock.
 */
import { useRef, useState } from 'react'
import {
  cvFromTalent,
  cvLayout,
  cvProblems,
  headingOf,
  LANGUAGE_NAMES,
  marketTips,
  moveSection,
  PROFESSIONS,
  toggleSection,
  type Practice,
} from '../../recruit/cv'
import { listOf } from '../../recruit/checks'
import { CV_THEME_COLOURS, unprintable } from '../../recruit/pdf'
import { downloadCv } from './downloads'
import { createRecord, deleteRecord, type RecordOf } from '../../recruit/repo'
import {
  CV_SECTIONS,
  CV_THEMES,
  CvSchema,
  DATE_STYLES,
  DOC_LANGUAGES,
  type Cv,
} from '../../recruit/schema'
import {
  Area,
  Check,
  Choice,
  Chips,
  ConfirmButton,
  CountrySelect,
  PictureField,
  Repeat,
  SaveStatus,
  Text,
} from './fields'
import { LANGUAGE_LEVELS, primaryButton, secondaryButton } from './labels'
import { CvPaper } from './Papers'
import { printPaper } from './print'
import { SAVE_TEXT, useRecordEditor } from './useRecords'

const STEPS = [
  'Personal',
  'Skills',
  'Experience',
  'Education',
  'Projects',
  'Contact',
  'Layout',
] as const
type Step = (typeof STEPS)[number]

const DATE_NAMES: Record<Cv['dates'], string> = {
  'day-month-year': 'Day Month Year (28 November 2026)',
  'month-day-year': 'Month Day, Year (November 28, 2026)',
  'year-month-day': 'Year-Month-Day (2026-11-28)',
}

/** Every text in a CV, for checking what the PDF can print. */
function allText(cv: Cv): string[] {
  return [JSON.stringify({ ...cv, photo: '' })]
}

export function CvBuilder({
  cvs,
  profile,
  practice,
  open,
  onOpen,
  onChanged,
}: {
  cvs: Array<RecordOf<'cv'>>
  profile: RecordOf<'talent'> | null
  practice: Practice
  /** The CV being edited, if any. */
  open: string | null
  onOpen: (id: string | null) => void
  onChanged: () => Promise<void> | void
}) {
  const [busy, setBusy] = useState(false)
  const editing = open ? cvs.find((c) => c.id === open) : undefined
  if (editing)
    return (
      <CvEditor
        key={editing.id}
        record={editing}
        practice={practice}
        onClose={() => onOpen(null)}
        onChanged={onChanged}
      />
    )

  const create = async (cv: Cv) => {
    setBusy(true)
    const doc = await createRecord({ type: 'cv', data: cv })
    await onChanged()
    setBusy(false)
    onOpen(doc.id)
  }

  return (
    <div className="space-y-4" data-testid="gamhub-cvs">
      <header className="rounded-xl bg-[#0f1b2d] p-5 text-white">
        <h2 className="text-xl font-bold">CV Builder</h2>
        <p className="text-sm text-slate-300">
          Professional, ATS-friendly CVs. Keep a version for each kind of job, company or
          country. Free and unlimited.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {profile && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void create(cvFromTalent(profile.content.data))}
              className="rounded-md bg-[#C89B3C] px-3 py-1.5 text-sm font-semibold text-[#0f1b2d] hover:bg-amber-400"
            >
              + New CV from my profile
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void create(CvSchema.parse({}))}
            className="rounded-md bg-white/10 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/20"
          >
            + New blank CV
          </button>
        </div>
      </header>
      {cvs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
          No CVs yet.{' '}
          {profile
            ? 'Start from your talent profile, or from a blank page.'
            : 'Start from a blank page.'}
        </p>
      ) : (
        <ul className="space-y-2">
          {cvs.map((c) => {
            const d = c.content.data
            return (
              <li
                key={c.id}
                data-testid="cv-item"
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
              >
                <span
                  aria-hidden
                  className="h-10 w-2 rounded"
                  style={{ background: CV_THEME_COLOURS[d.theme].accent }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">
                    {d.fullname || 'Untitled CV'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {[
                      d.target || 'General',
                      d.title,
                      CV_THEME_COLOURS[d.theme].label,
                      LANGUAGE_NAMES[d.language],
                    ]
                      .filter(Boolean)
                      .join(' · ')}{' '}
                    · changed {new Date(c.updatedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpen(c.id)}
                    className={primaryButton}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void create({
                        ...d,
                        target: d.target ? `${d.target} (copy)` : 'Copy',
                      })
                    }
                    className={secondaryButton}
                  >
                    Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadCv(d, practice, c.title)}
                    className={secondaryButton}
                  >
                    Download PDF
                  </button>
                  <ConfirmButton
                    label="Delete"
                    question={`Delete the CV "${c.title}"?`}
                    onConfirm={async () => {
                      await deleteRecord(c.id)
                      await onChanged()
                    }}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function CvEditor({
  record,
  practice,
  onClose,
  onChanged,
}: {
  record: RecordOf<'cv'>
  practice: Practice
  onClose: () => void
  onChanged: () => Promise<void> | void
}) {
  const {
    data: cv,
    change,
    state,
    flush,
  } = useRecordEditor(record, () => void onChanged())
  const [step, setStep] = useState<Step>('Personal')
  const [notice, setNotice] = useState<string | null>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const layout = cvLayout(cv, practice)
  const missing = unprintable(allText(cv))
  const profession = PROFESSIONS.find((p) => p.id === cv.profession)
  const tips = marketTips(cv.targetCountry)

  const download = async () => {
    const problems = cvProblems(cv)
    if (problems.length) {
      setNotice(`Please fill in ${listOf(problems)} first.`)
      setStep(
        problems.some((p) => /mail/.test(p)) && problems.length === 1
          ? 'Contact'
          : 'Personal',
      )
      return
    }
    await flush()
    await downloadCv(cv, practice, record.title)
    setNotice('CV downloaded ✦')
  }

  return (
    <div className="space-y-4" data-testid="cv-editor">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-amber-800 hover:underline"
        >
          ← My CVs
        </button>
        <h2 className="flex-1 text-lg font-bold text-slate-900">{record.title}</h2>
        <SaveStatus text={SAVE_TEXT[state]} state={state} />
        <button type="button" onClick={() => void download()} className={primaryButton}>
          Download PDF
        </button>
        <button
          type="button"
          onClick={() =>
            paperRef.current?.firstElementChild &&
            printPaper(
              paperRef.current.firstElementChild as HTMLElement,
              record.title,
              cv.page,
            )
          }
          className={secondaryButton}
        >
          Print / Save as PDF
        </button>
      </div>
      {notice && (
        <p
          role="status"
          className="rounded-md bg-amber-50 p-2 text-sm text-amber-900 ring-1 ring-amber-200"
        >
          {notice}
        </p>
      )}
      {missing.length > 0 && (
        <p
          role="note"
          className="rounded-md bg-sky-50 p-2 text-sm text-sky-900 ring-1 ring-sky-200"
        >
          The downloaded PDF cannot show some letters ({missing.slice(0, 8).join(' ')}).
          Use "Print / Save as PDF", which keeps every letter.
        </p>
      )}
      <nav aria-label="CV steps" className="flex flex-wrap gap-1">
        {STEPS.map((s, i) => (
          <button
            key={s}
            type="button"
            aria-current={step === s ? 'step' : undefined}
            onClick={() => setStep(s)}
            className={`rounded-full px-3 py-1 text-sm ${step === s ? 'bg-[#0f1b2d] text-[#C89B3C]' : 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50'}`}
          >
            {i + 1}. {s}
          </button>
        ))}
      </nav>
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          {step === 'Personal' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Text
                  label="Full Name"
                  required
                  value={cv.fullname}
                  onChange={(fullname) => change({ fullname })}
                  max={100}
                />
                <Text
                  label="Professional Title"
                  required
                  value={cv.title}
                  onChange={(title) => change({ title })}
                  max={100}
                />
                <Text
                  label="Location"
                  value={cv.location}
                  onChange={(location) => change({ location })}
                  placeholder="e.g. Kololi, The Gambia"
                  max={150}
                />
              </div>
              <PictureField
                label="Profile Photo"
                kind="photo"
                value={cv.photo}
                onChange={(photo) => change({ photo })}
              />
              <Area
                label="Professional Summary"
                value={cv.summary}
                onChange={(summary) => change({ summary })}
                max={1500}
                rows={5}
              />
              <p className="text-xs text-slate-500">
                <strong>💡 Tip:</strong> Write a concise 2-3 sentence summary focusing on
                your most relevant experience and top skills.
              </p>
            </>
          )}
          {step === 'Skills' && (
            <>
              <Chips
                label="Technical Skills"
                value={cv.skills}
                onChange={(skills) => change({ skills })}
                placeholder="Type a skill and press Enter"
              />
              <Chips
                label="Core Competencies"
                value={cv.competencies}
                onChange={(competencies) => change({ competencies })}
                max={30}
              />
              <Repeat
                label="Languages"
                itemName="Language"
                addLabel="Add Language"
                max={15}
                items={cv.languages}
                onChange={(languages) => change({ languages })}
                blank={() => ({ lang: '', level: '' })}
                render={(l, set) => (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Text
                      label="Language"
                      value={l.lang}
                      onChange={(lang) => set({ ...l, lang })}
                      max={80}
                    />
                    <Choice
                      label="Level"
                      value={l.level}
                      onChange={(level) => set({ ...l, level })}
                      options={LANGUAGE_LEVELS}
                      empty="Select"
                    />
                  </div>
                )}
              />
              <p className="text-xs text-slate-500">
                <strong>💡 Tip:</strong> List 6-10 skills. Focus on what's most relevant
                to the roles you're applying for.
              </p>
            </>
          )}
          {step === 'Experience' && (
            <Repeat
              label="Work Experience"
              itemName="Position"
              addLabel="Add Position"
              max={20}
              items={cv.experience}
              onChange={(experience) => change({ experience })}
              blank={() => ({ title: '', org: '', duration: '', desc: '' })}
              render={(e, set) => (
                <div className="grid gap-2 sm:grid-cols-3">
                  <Text
                    label="Job Title"
                    value={e.title}
                    onChange={(title) => set({ ...e, title })}
                    max={100}
                  />
                  <Text
                    label="Organisation"
                    value={e.org}
                    onChange={(org) => set({ ...e, org })}
                    max={100}
                  />
                  <Text
                    label="Duration"
                    value={e.duration}
                    onChange={(duration) => set({ ...e, duration })}
                    placeholder="Jan 2021 – Present"
                    max={60}
                  />
                  <div className="sm:col-span-3">
                    <Area
                      label="Key responsibilities and achievements"
                      hint="one per line"
                      value={e.desc}
                      onChange={(desc) => set({ ...e, desc })}
                      max={1500}
                      rows={4}
                    />
                  </div>
                </div>
              )}
            />
          )}
          {step === 'Education' && (
            <>
              <Repeat
                label="Education & Qualifications"
                itemName="Qualification"
                addLabel="Add Education"
                max={15}
                items={cv.education}
                onChange={(education) => change({ education })}
                blank={() => ({ qualification: '', institution: '', year: '' })}
                render={(e, set) => (
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Text
                      label="Qualification"
                      value={e.qualification}
                      onChange={(qualification) => set({ ...e, qualification })}
                      max={160}
                    />
                    <Text
                      label="Institution"
                      value={e.institution}
                      onChange={(institution) => set({ ...e, institution })}
                      max={160}
                    />
                    <Text
                      label="Year"
                      value={e.year}
                      onChange={(year) => set({ ...e, year })}
                      max={20}
                    />
                  </div>
                )}
              />
              <Repeat
                label="Certifications & Professional Training"
                itemName="Certification"
                addLabel="Add Certification"
                max={20}
                items={cv.certifications}
                onChange={(certifications) => change({ certifications })}
                blank={() => ({ name: '', org: '', year: '' })}
                render={(c, set) => (
                  <div className="grid gap-2 sm:grid-cols-3">
                    <Text
                      label="Certification"
                      value={c.name}
                      onChange={(name) => set({ ...c, name })}
                      max={120}
                    />
                    <Text
                      label="Issued by"
                      value={c.org}
                      onChange={(org) => set({ ...c, org })}
                      max={100}
                    />
                    <Text
                      label="Year"
                      value={c.year}
                      onChange={(year) => set({ ...c, year })}
                      max={20}
                    />
                  </div>
                )}
              />
              <p className="text-xs text-slate-500">
                <strong>💡 Tip:</strong> List your most recent qualification first.
                Include professional certifications too.
              </p>
            </>
          )}
          {step === 'Projects' && (
            <Repeat
              label={headingOf(cv, 'projects')}
              itemName="Project"
              addLabel="Add Project"
              max={15}
              items={cv.achievements}
              onChange={(achievements) => change({ achievements })}
              blank={() => ({ title: '', tools: '', desc: '', link: '' })}
              render={(a, set) => (
                <div className="grid gap-2 sm:grid-cols-2">
                  <Text
                    label="Title"
                    value={a.title}
                    onChange={(title) => set({ ...a, title })}
                    max={160}
                  />
                  <Text
                    label="Tools & Methods"
                    value={a.tools}
                    onChange={(tools) => set({ ...a, tools })}
                    max={200}
                  />
                  <div className="sm:col-span-2">
                    <Area
                      label="Description"
                      hint="one point per line"
                      value={a.desc}
                      onChange={(desc) => set({ ...a, desc })}
                      max={1500}
                      rows={3}
                    />
                  </div>
                  <Text
                    label="Link"
                    type="url"
                    value={a.link}
                    onChange={(link) => set({ ...a, link })}
                    max={500}
                  />
                </div>
              )}
            />
          )}
          {step === 'Contact' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Text
                  label="Email"
                  required
                  type="email"
                  value={cv.email}
                  onChange={(email) => change({ email })}
                  max={200}
                />
                <Text
                  label="Phone"
                  hint="with country code, e.g. +220"
                  type="tel"
                  value={cv.phone}
                  onChange={(phone) => change({ phone })}
                  max={40}
                />
                <Text
                  label="LinkedIn / Portfolio"
                  type="url"
                  value={cv.linkedin}
                  onChange={(linkedin) => change({ linkedin })}
                  max={500}
                />
              </div>
              <Repeat
                label="References"
                itemName="Reference"
                addLabel="Add Reference"
                max={6}
                items={cv.references}
                onChange={(references) => change({ references })}
                blank={() => ({ name: '', pos: '', company: '', contact: '' })}
                render={(r, set) => (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Text
                      label="Full Name"
                      value={r.name}
                      onChange={(name) => set({ ...r, name })}
                      placeholder="e.g. Omar Touray"
                      max={100}
                    />
                    <Text
                      label="Position / Title"
                      value={r.pos}
                      onChange={(pos) => set({ ...r, pos })}
                      max={100}
                    />
                    <Text
                      label="Organisation"
                      value={r.company}
                      onChange={(company) => set({ ...r, company })}
                      max={100}
                    />
                    <Text
                      label="Contact Info"
                      value={r.contact}
                      onChange={(contact) => set({ ...r, contact })}
                      max={100}
                    />
                  </div>
                )}
              />
              <Check
                label="References available upon request"
                checked={cv.refsOnRequest}
                onChange={(refsOnRequest) => change({ refsOnRequest })}
              />
            </>
          )}
          {step === 'Layout' && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <Text
                  label="What this version is for"
                  value={cv.target}
                  onChange={(target) => change({ target })}
                  placeholder="e.g. Banking jobs in Ghana"
                  max={160}
                />
                <CountrySelect
                  label="Country you are applying in"
                  value={cv.targetCountry}
                  onChange={(targetCountry) => change({ targetCountry })}
                  empty="Any country"
                />
                <Choice
                  label="Profession"
                  value={cv.profession}
                  onChange={(p) => change({ profession: p })}
                  options={PROFESSIONS.map((p) => ({ id: p.id, label: p.label }))}
                  empty="Select profession"
                />
                <Choice
                  label="Theme"
                  value={cv.theme}
                  onChange={(theme) => change({ theme })}
                  options={CV_THEMES.map((t) => ({
                    id: t,
                    label: CV_THEME_COLOURS[t].label,
                  }))}
                />
                <Choice
                  label="Headings in"
                  value={cv.language}
                  onChange={(language) => change({ language })}
                  options={DOC_LANGUAGES.map((l) => ({
                    id: l,
                    label: LANGUAGE_NAMES[l],
                  }))}
                />
                <Choice
                  label="Date style"
                  value={cv.dates}
                  onChange={(dates) => change({ dates })}
                  options={DATE_STYLES.map((d) => ({ id: d, label: DATE_NAMES[d] }))}
                />
                <Choice
                  label="Paper"
                  value={cv.page}
                  onChange={(page) => change({ page })}
                  options={[
                    { id: 'a4', label: 'A4 (most countries)' },
                    { id: 'letter', label: 'US Letter (United States, Canada)' },
                  ]}
                />
              </div>
              {(profession || tips.length > 0) && (
                <ul className="list-disc space-y-1 rounded-md bg-amber-50 p-3 pl-8 text-sm text-amber-900">
                  {profession && <li>{profession.tip}.</li>}
                  {tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              )}
              <fieldset className="space-y-1">
                <legend className="text-sm font-semibold text-slate-900">
                  Sections: order and what is shown
                </legend>
                <ul className="space-y-1">
                  {[
                    ...cv.sections,
                    ...CV_SECTIONS.filter((s) => !cv.sections.includes(s)),
                  ].map((s) => {
                    const shown = cv.sections.includes(s)
                    const i = cv.sections.indexOf(s)
                    return (
                      <li
                        key={s}
                        className="flex items-center gap-2 rounded-md bg-slate-50 px-2 py-1 text-sm"
                      >
                        <input
                          type="checkbox"
                          aria-label={`Show ${headingOf(cv, s)}`}
                          checked={shown}
                          onChange={() =>
                            change({ sections: toggleSection(cv.sections, s) })
                          }
                          className="h-4 w-4 accent-amber-600"
                        />
                        <span
                          className={`flex-1 ${shown ? 'text-slate-900' : 'text-slate-400'}`}
                        >
                          {headingOf(cv, s)}
                        </span>
                        {shown && (
                          <>
                            <button
                              type="button"
                              disabled={i === 0}
                              aria-label={`Move ${headingOf(cv, s)} up`}
                              onClick={() =>
                                change({ sections: moveSection(cv.sections, s, -1) })
                              }
                              className="px-1 disabled:opacity-30"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={i === cv.sections.length - 1}
                              aria-label={`Move ${headingOf(cv, s)} down`}
                              onClick={() =>
                                change({ sections: moveSection(cv.sections, s, 1) })
                              }
                              className="px-1 disabled:opacity-30"
                            >
                              ↓
                            </button>
                          </>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </fieldset>
              <Check
                label="Include my practice in GamHub WorkSim (labelled as simulation practice, never as work experience)"
                checked={cv.includePractice}
                onChange={(includePractice) => change({ includePractice })}
              />
            </>
          )}
          <div className="flex justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={step === STEPS[0]}
              onClick={() => setStep(STEPS[STEPS.indexOf(step) - 1])}
              className={secondaryButton}
            >
              ← Back
            </button>
            {step !== STEPS.at(-1) ? (
              <button
                type="button"
                onClick={() => setStep(STEPS[STEPS.indexOf(step) + 1])}
                className={primaryButton}
              >
                Next →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void download()}
                className={primaryButton}
              >
                ✦ Generate my CV (PDF)
              </button>
            )}
          </div>
        </div>
        <div
          ref={paperRef}
          className="min-w-0 overflow-auto rounded-xl bg-slate-200 p-4 xl:sticky xl:top-0 xl:max-h-[calc(100vh-10rem)] xl:self-start"
          aria-label="CV preview"
        >
          <CvPaper layout={layout} cv={cv} />
        </div>
      </div>
    </div>
  )
}
