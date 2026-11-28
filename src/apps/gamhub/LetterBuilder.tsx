/**
 * GamHub Jobs' Cover Letter builder: the player's letters, each written for
 * one job (from a CV and the board), with v94's tones, themes and paragraph
 * writer, a live preview, a PDF made on this computer and printing. Free and
 * unlimited.
 */
import { useRef, useState } from 'react'
import type { BoardJob } from '../../recruit/board'
import { LANGUAGE_NAMES } from '../../recruit/cv'
import {
  CLOSINGS,
  hasPlaceholders,
  jobText,
  LETTER_THEMES,
  letterFor,
  letterLayout,
  PARAGRAPH_NAMES,
  PLACEHOLDERS,
  TONES,
  writeAll,
  writeParagraph,
} from '../../recruit/letter'
import { unprintable } from '../../recruit/pdf'
import { createRecord, deleteRecord, type RecordOf } from '../../recruit/repo'
import {
  DOC_LANGUAGES,
  LETTER_THEMES as THEME_IDS,
  PARAGRAPHS,
  type Cv,
  type Letter,
} from '../../recruit/schema'
import { Choice, ConfirmButton, CountrySelect, SaveStatus, Text } from './fields'
import { downloadLetter } from './downloads'
import { inputClass, primaryButton, secondaryButton } from './labels'
import { LetterPaper } from './Papers'
import { printPaper } from './print'
import { SAVE_TEXT, useRecordEditor } from './useRecords'

export function LetterBuilder({
  letters,
  cvs,
  jobs,
  open,
  onOpen,
  onChanged,
}: {
  letters: Array<RecordOf<'letter'>>
  cvs: Array<RecordOf<'cv'>>
  jobs: BoardJob[]
  open: string | null
  onOpen: (id: string | null) => void
  onChanged: () => Promise<void> | void
}) {
  const [cvId, setCvId] = useState(cvs[0]?.id ?? '')
  const [jobKey, setJobKey] = useState('')
  const editing = open ? letters.find((l) => l.id === open) : undefined
  if (editing)
    return (
      <LetterEditor
        key={editing.id}
        record={editing}
        cvs={cvs}
        jobs={jobs}
        onClose={() => onOpen(null)}
        onChanged={onChanged}
      />
    )

  const create = async () => {
    const cv = cvs.find((c) => c.id === cvId)
    const job = jobs.find((j) => j.key === jobKey) ?? null
    const doc = await createRecord({
      type: 'letter',
      data: letterFor(cv ? { id: cv.id, cv: cv.content.data } : null, job),
    })
    await onChanged()
    onOpen(doc.id)
  }

  return (
    <div className="space-y-4" data-testid="gamhub-letters">
      <header className="space-y-3 rounded-xl bg-[#0f1b2d] p-5 text-white">
        <div>
          <h2 className="text-xl font-bold">Cover Letter</h2>
          <p className="text-sm text-slate-300">
            A letter for each job, written from your CV. Free and unlimited.
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <label className="space-y-1 text-sm">
            <span>From my CV</span>
            <select
              value={cvId}
              onChange={(e) => setCvId(e.target.value)}
              className={`${inputClass} text-slate-900`}
            >
              <option value="">No CV (fill in by hand)</option>
              {cvs.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>For the job</span>
            <select
              value={jobKey}
              onChange={(e) => setJobKey(e.target.value)}
              className={`${inputClass} text-slate-900`}
            >
              <option value="">A job not on the board</option>
              {jobs.map((j) => (
                <option key={j.key} value={j.key}>
                  {j.job.title}
                  {j.company ? ` – ${j.company.company.name}` : ''}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => void create()}
              className="rounded-md bg-[#C89B3C] px-3 py-1.5 text-sm font-semibold text-[#0f1b2d] hover:bg-amber-400"
            >
              + New cover letter
            </button>
          </div>
        </div>
      </header>
      {letters.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">
          No cover letters yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {letters.map((l) => {
            const d = l.content.data
            return (
              <li
                key={l.id}
                data-testid="letter-item"
                className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3"
              >
                <span
                  aria-hidden
                  className="h-10 w-2 rounded"
                  style={{ background: LETTER_THEMES[d.theme].bar }}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-slate-900">{l.title}</p>
                  <p className="text-xs text-slate-500">
                    {[
                      TONES[d.tone].label,
                      LANGUAGE_NAMES[d.language],
                      `changed ${new Date(l.updatedAt).toLocaleDateString()}`,
                    ].join(' · ')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpen(l.id)}
                    className={primaryButton}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadLetter(d, l.title)}
                    className={secondaryButton}
                  >
                    Download PDF
                  </button>
                  <ConfirmButton
                    label="Delete"
                    question={`Delete the letter "${l.title}"?`}
                    onConfirm={async () => {
                      await deleteRecord(l.id)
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

function LetterEditor({
  record,
  cvs,
  jobs,
  onClose,
  onChanged,
}: {
  record: RecordOf<'letter'>
  cvs: Array<RecordOf<'cv'>>
  jobs: BoardJob[]
  onClose: () => void
  onChanged: () => Promise<void> | void
}) {
  const {
    data: l,
    change,
    state,
    flush,
  } = useRecordEditor(record, () => void onChanged())
  const [notice, setNotice] = useState<string | null>(null)
  const paperRef = useRef<HTMLDivElement>(null)
  const cv: Cv | null = cvs.find((c) => c.id === l.cvId)?.content.data ?? null
  const job = jobs.find((j) => j.key === l.jobRef) ?? null
  const ctx = { letter: l, cv, jobText: jobText(job) }
  const layout = letterLayout(l)
  const missing = unprintable([JSON.stringify(l)])

  const importCv = (id: string) => {
    const from = cvs.find((c) => c.id === id)?.content.data
    if (!from) {
      change({ cvId: '' })
      return
    }
    change({
      cvId: id,
      fullname: from.fullname,
      myTitle: from.title,
      email: from.email,
      phone: from.phone,
      location: from.location,
    })
    setNotice('CV details imported ✦ Fill in the job details to personalise.')
  }
  const chooseJob = (key: string) => {
    const next = jobs.find((j) => j.key === key) ?? null
    if (!next) {
      change({ jobRef: '' })
      return
    }
    const filled = letterFor(null, next)
    change({
      jobRef: key,
      jobTitle: filled.jobTitle,
      company: filled.company,
      companyCountry: filled.companyCountry,
      companyAddress: filled.companyAddress,
      jobSource: filled.jobSource,
    })
  }
  const set = (patch: Partial<Letter>) => change(patch)

  return (
    <div className="space-y-4" data-testid="letter-editor">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-amber-800 hover:underline"
        >
          ← My cover letters
        </button>
        <h2 className="flex-1 text-lg font-bold text-slate-900">{record.title}</h2>
        <SaveStatus text={SAVE_TEXT[state]} state={state} />
        <button
          type="button"
          onClick={async () => {
            if (hasPlaceholders(l)) {
              setNotice(
                'Some paragraphs still show example text. Write them (or use "Write for me") before sending.',
              )
            }
            await flush()
            await downloadLetter(l, record.title)
          }}
          className={primaryButton}
        >
          Download PDF
        </button>
        <button
          type="button"
          onClick={() =>
            paperRef.current?.firstElementChild &&
            printPaper(
              paperRef.current.firstElementChild as HTMLElement,
              record.title,
              l.page,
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
      <div className="grid gap-5 xl:grid-cols-2">
        <div className="space-y-4">
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-48 flex-1">
                <Choice
                  label="Import from CV"
                  value={l.cvId}
                  onChange={importCv}
                  options={cvs.map((c) => ({ id: c.id, label: c.title }))}
                  empty="No CV"
                />
              </div>
              <div className="min-w-48 flex-1">
                <Choice
                  label="Job on the board"
                  value={l.jobRef}
                  onChange={chooseJob}
                  options={jobs.map((j) => ({
                    id: j.key,
                    label: `${j.job.title}${j.company ? ` – ${j.company.company.name}` : ''}`,
                  }))}
                  empty="Not on the board"
                />
              </div>
            </div>
            <h3 className="font-semibold text-slate-900">Your details</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Text
                label="Full Name"
                value={l.fullname}
                onChange={(fullname) => set({ fullname })}
                max={100}
              />
              <Text
                label="Your Title"
                value={l.myTitle}
                onChange={(myTitle) => set({ myTitle })}
                max={100}
              />
              <Text
                label="Email"
                type="email"
                value={l.email}
                onChange={(email) => set({ email })}
                max={200}
              />
              <Text
                label="Phone"
                type="tel"
                value={l.phone}
                onChange={(phone) => set({ phone })}
                max={40}
              />
              <Text
                label="Location"
                value={l.location}
                onChange={(location) => set({ location })}
                max={150}
              />
            </div>
            <h3 className="font-semibold text-slate-900">The job</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Text
                label="Job Title"
                value={l.jobTitle}
                onChange={(jobTitle) => set({ jobTitle })}
                max={160}
              />
              <Text
                label="Company"
                value={l.company}
                onChange={(company) => set({ company })}
                max={160}
              />
              <CountrySelect
                label="Company's country"
                value={l.companyCountry}
                onChange={(companyCountry) => set({ companyCountry })}
                empty="Not said"
              />
              <Text
                label="Hiring Manager"
                hint="optional"
                value={l.hiringManager}
                onChange={(hiringManager) => set({ hiringManager })}
                max={100}
              />
              <Text
                label="Company Address"
                hint="optional"
                value={l.companyAddress}
                onChange={(companyAddress) => set({ companyAddress })}
                max={300}
              />
              <Text
                label="Where you saw it"
                hint="optional"
                value={l.jobSource}
                onChange={(jobSource) => set({ jobSource })}
                max={100}
              />
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <fieldset>
              <legend className="mb-1 font-semibold text-slate-900">Tone</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Object.entries(TONES).map(([id, t]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={l.tone === id}
                    onClick={() => set({ tone: id as Letter['tone'] })}
                    className={`rounded-lg p-2 text-left text-sm ring-1 ${l.tone === id ? 'bg-amber-50 ring-amber-500' : 'bg-white ring-slate-200 hover:ring-amber-300'}`}
                  >
                    <span className="block font-medium text-slate-900">{t.label}</span>
                    <span className="text-xs text-slate-600">{t.energy}</span>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold text-slate-900">The letter</h3>
              <button
                type="button"
                onClick={() => {
                  set({ paragraphs: writeAll(ctx) })
                  setNotice(
                    'Cover letter written! Review and personalise each paragraph. ✦',
                  )
                }}
                className={primaryButton}
              >
                ✦ Write the whole letter
              </button>
            </div>
            <p className="text-xs text-slate-500">
              "Write for me" fills a paragraph from your CV and the job using fixed
              sentences on this computer (no AI model, nothing sent anywhere). Read and
              change every paragraph before you send it.
            </p>
            {PARAGRAPHS.map((p) => (
              <div key={p} className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`para-${p}`}
                    className="text-sm font-medium text-slate-800"
                  >
                    {PARAGRAPH_NAMES[p]}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      set({
                        paragraphs: { ...l.paragraphs, [p]: writeParagraph(p, ctx) },
                      })
                    }
                    className="text-sm font-medium text-amber-800 hover:underline"
                  >
                    ✦ Write for me
                  </button>
                </div>
                <textarea
                  id={`para-${p}`}
                  value={l.paragraphs[p]}
                  maxLength={2000}
                  rows={4}
                  placeholder={PLACEHOLDERS[p]}
                  onChange={(e) =>
                    set({ paragraphs: { ...l.paragraphs, [p]: e.target.value } })
                  }
                  className={inputClass}
                />
              </div>
            ))}
            <div className="grid gap-3 sm:grid-cols-2">
              <Text
                label="Closing phrase"
                value={l.closingPhrase}
                onChange={(closingPhrase) => set({ closingPhrase })}
                placeholder={CLOSINGS[l.language]}
                max={60}
              />
              <Text
                label="Date"
                hint="empty for today"
                value={l.date}
                onChange={(date) => set({ date })}
                max={40}
              />
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <fieldset>
              <legend className="mb-1 font-semibold text-slate-900">Theme</legend>
              <div className="flex flex-wrap gap-2">
                {THEME_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={l.theme === id}
                    onClick={() => set({ theme: id })}
                    className={`flex items-center gap-2 rounded-md px-2 py-1 text-sm ring-1 ${l.theme === id ? 'ring-2 ring-amber-500' : 'ring-slate-200'}`}
                  >
                    <span
                      aria-hidden
                      className="h-4 w-4 rounded"
                      style={{
                        background: LETTER_THEMES[id].bar,
                        outline: '1px solid #ddd',
                      }}
                    />
                    {LETTER_THEMES[id].label}
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              <Choice
                label="Letter language"
                hint="greeting, subject and closing"
                value={l.language}
                onChange={(language) => set({ language })}
                options={DOC_LANGUAGES.map((x) => ({ id: x, label: LANGUAGE_NAMES[x] }))}
              />
              <Choice
                label="Paper"
                value={l.page}
                onChange={(page) => set({ page })}
                options={[
                  { id: 'a4', label: 'A4' },
                  { id: 'letter', label: 'US Letter' },
                ]}
              />
            </div>
            {l.language !== 'en' && (
              <p className="text-xs text-slate-500">
                "Write for me" writes in English; translate the paragraphs as you need.
              </p>
            )}
          </section>
        </div>
        <div
          ref={paperRef}
          className="min-w-0 overflow-auto rounded-xl bg-slate-200 p-4 xl:sticky xl:top-0 xl:max-h-[calc(100vh-10rem)] xl:self-start"
          aria-label="Letter preview"
        >
          <LetterPaper layout={layout} letter={l} />
        </div>
      </div>
    </div>
  )
}
