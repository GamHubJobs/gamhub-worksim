/**
 * "Post My Profile" (v94), made into a profile the player keeps: create,
 * edit, preview, publish to the Talent Board, unpublish and delete. Free,
 * with no share-to-unlock. Contact details appear on the published profile
 * only if the player chooses; nationality is never asked for.
 */
import { useState } from 'react'
import { listOf, MIN_SUMMARY, talentProblems } from '../../recruit/checks'
import { dialCode } from '../../recruit/countries'
import { createRecord, deleteRecord, type RecordOf } from '../../recruit/repo'
import { blank, EMPLOYMENT } from '../../recruit/schema'
import { SUMMARY_TONES, talentSummary } from '../../recruit/writers'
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
  AVAILABILITY,
  CATEGORIES,
  EMPLOYMENT_LABELS,
  LANGUAGE_LEVELS,
  payInCountry,
  primaryButton,
  REMOTE_LABELS,
  secondaryButton,
  YEARS,
} from './labels'
import { SAVE_TEXT, useRecordEditor } from './useRecords'
import { TalentPage } from './views'

export function MyProfile({
  profile,
  playerName,
  onChanged,
  onMakeCv,
}: {
  profile: RecordOf<'talent'> | null
  playerName: string
  onChanged: () => Promise<void> | void
  onMakeCv: (profileId: string) => void
}) {
  const [busy, setBusy] = useState(false)
  if (!profile)
    return (
      <div
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
        data-testid="gamhub-no-profile"
      >
        <h2 className="text-xl font-bold text-slate-900">🌟 Post My Profile</h2>
        <p className="text-sm text-slate-700">
          Create a talent profile that employers can find on the Talent Board. Start it
          now and publish when it is ready; it is free and you can change or remove it at
          any time. It is kept on this computer.
        </p>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            const base = blank('talent')
            await createRecord({ ...base, data: { ...base.data, name: playerName } })
            await onChanged()
            setBusy(false)
          }}
          className={primaryButton}
        >
          Create my profile
        </button>
      </div>
    )
  return (
    <ProfileEditor
      key={profile.id}
      record={profile}
      onChanged={onChanged}
      onMakeCv={onMakeCv}
    />
  )
}

function ProfileEditor({
  record,
  onChanged,
  onMakeCv,
}: {
  record: RecordOf<'talent'>
  onChanged: () => Promise<void> | void
  onMakeCv: (profileId: string) => void
}) {
  const {
    data: t,
    change,
    state,
    flush,
  } = useRecordEditor(record, () => void onChanged())
  const [preview, setPreview] = useState(false)
  const problems = talentProblems(t)
  const published = t.status === 'published'

  if (preview)
    return (
      <TalentPage
        entry={{ key: `mine:${record.id}`, source: 'mine', talent: t, updatedAt: 0 }}
        onBack={() => setPreview(false)}
      />
    )

  return (
    <div className="space-y-5" data-testid="profile-editor">
      <div className="sticky top-0 z-10 space-y-2 border-b border-slate-200 bg-slate-50/95 pb-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex-1 text-lg font-bold text-slate-900">My talent profile</h2>
          <SaveStatus text={SAVE_TEXT[state]} state={state} />
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${published ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-900 ring-amber-200'}`}
          >
            {published ? 'Published on the Talent Board' : 'Draft: only you can see it'}
          </span>
          <button
            type="button"
            onClick={() => setPreview(true)}
            className={secondaryButton}
          >
            Preview
          </button>
          <button
            type="button"
            onClick={async () => {
              await flush()
              onMakeCv(record.id)
            }}
            className={secondaryButton}
          >
            Make a CV from it
          </button>
          {published ? (
            <button
              type="button"
              onClick={() => change({ status: 'draft' })}
              className={secondaryButton}
            >
              Unpublish
            </button>
          ) : (
            <button
              type="button"
              disabled={problems.length > 0}
              onClick={() =>
                change({ status: 'published', publishedAt: t.publishedAt ?? Date.now() })
              }
              className={primaryButton}
            >
              Publish
            </button>
          )}
          <ConfirmButton
            label="Delete"
            question="Delete your talent profile? This cannot be undone."
            onConfirm={async () => {
              await flush()
              await deleteRecord(record.id)
              await onChanged()
            }}
          />
        </div>
        {!published && problems.length > 0 && (
          <p className="text-xs text-slate-600" data-testid="publish-needs">
            To publish, add {listOf(problems)}. Your draft is saved as you type.
          </p>
        )}
      </div>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="font-semibold text-slate-900">About you</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text
            label="Full Name"
            required
            value={t.name}
            onChange={(name) => change({ name })}
            placeholder="e.g. Fatou Jallow"
            max={100}
          />
          <Text
            label="Professional Title"
            required
            value={t.title}
            onChange={(title) => change({ title })}
            placeholder="e.g. Senior Marketing Manager"
            max={120}
          />
          <Choice
            label="Profession Category"
            required
            value={t.category}
            onChange={(category) => change({ category })}
            options={CATEGORIES}
            empty="Select category"
          />
          <Choice
            label="Years of Experience"
            value={t.experience}
            onChange={(experience) => change({ experience })}
            options={YEARS}
            empty="Select"
          />
        </div>
        <PictureField
          label="Profile Photo"
          kind="photo"
          value={t.photo}
          onChange={(photo) => change({ photo })}
        />
        <Pills
          label="Availability *"
          single
          options={AVAILABILITY.map((a) => ({ id: a, label: a }))}
          chosen={[t.availability]}
          onChange={([availability]) => change({ availability })}
        />
        <Area
          label="Professional Summary"
          required
          hint={`min ${MIN_SUMMARY} characters`}
          value={t.summary}
          onChange={(summary) => change({ summary })}
          max={2000}
          rows={5}
        />
        <Helper
          title="Summary: answer a few questions"
          initial={{ jobTitle: t.title, tone: 'confident', skills: t.skills.join(', ') }}
          questions={[
            { key: 'jobTitle', label: 'Your job title' },
            { key: 'years', label: 'Years of experience', placeholder: '5 years' },
            { key: 'industry', label: 'Industry', placeholder: 'banking' },
            { key: 'skills', label: 'Top skills (commas between)' },
            {
              key: 'orgTypes',
              label: 'Where you have worked',
              placeholder: 'banks and NGOs',
            },
            {
              key: 'strength',
              label: 'What you are known for',
              placeholder: 'clear communication',
            },
            { key: 'achievement', label: 'A recent achievement', long: true },
            { key: 'certs', label: 'Certifications' },
            { key: 'roleLooking', label: 'What you are looking for', long: true },
            { key: 'tone', label: 'Tone', options: Object.keys(SUMMARY_TONES) },
          ]}
          build={(a) => talentSummary(a as Parameters<typeof talentSummary>[0])}
          onUse={(summary) => change({ summary })}
        />
        <Chips
          label="Key Skills"
          value={t.skills}
          onChange={(skills) => change({ skills })}
          placeholder="Type a skill and press Enter"
        />
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <Repeat
          label="Work History"
          itemName="Job"
          addLabel="Add Work Experience"
          max={20}
          items={t.workHistory}
          onChange={(workHistory) => change({ workHistory })}
          blank={() => ({
            role: '',
            company: '',
            period: '',
            description: '',
            achievements: [],
          })}
          render={(w, set) => (
            <div className="grid gap-2 sm:grid-cols-3">
              <Text
                label="Role"
                value={w.role}
                onChange={(role) => set({ ...w, role })}
                max={120}
              />
              <Text
                label="Company"
                value={w.company}
                onChange={(company) => set({ ...w, company })}
                max={120}
              />
              <Text
                label="Period"
                value={w.period}
                onChange={(period) => set({ ...w, period })}
                placeholder="2021 – Present"
                max={60}
              />
              <div className="sm:col-span-3">
                <Area
                  label="What you did"
                  value={w.description}
                  onChange={(description) => set({ ...w, description })}
                  max={1500}
                  rows={2}
                />
              </div>
              <div className="sm:col-span-3">
                <Chips
                  label="Achievements"
                  value={w.achievements}
                  onChange={(achievements) => set({ ...w, achievements })}
                  placeholder="Grew sales by 20%"
                  max={10}
                />
              </div>
            </div>
          )}
        />
        <Repeat
          label="Education History"
          itemName="Qualification"
          addLabel="Add Education"
          max={20}
          items={t.education}
          onChange={(education) => change({ education })}
          blank={() => ({
            degree: '',
            institution: '',
            year: '',
            type: 'degree' as const,
          })}
          render={(e, set) => (
            <div className="grid gap-2 sm:grid-cols-4">
              <Text
                label="Qualification"
                value={e.degree}
                onChange={(degree) => set({ ...e, degree })}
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
              <Choice
                label="Type"
                value={e.type}
                onChange={(type) => set({ ...e, type })}
                options={[
                  { id: 'degree', label: 'Degree / diploma' },
                  { id: 'certification', label: 'Certification' },
                  { id: 'course', label: 'Course' },
                  { id: 'other', label: 'Other' },
                ]}
              />
            </div>
          )}
        />
        <Repeat
          label="Languages"
          itemName="Language"
          addLabel="Add Language"
          max={15}
          items={t.languages}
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
        <Repeat
          label="Portfolio Projects"
          itemName="Project"
          addLabel="Add Project"
          max={12}
          items={t.portfolio}
          onChange={(portfolio) => change({ portfolio })}
          blank={() => ({
            title: '',
            category: '',
            role: '',
            description: '',
            technologies: [],
            url: '',
          })}
          render={(p, set) => (
            <div className="grid gap-2 sm:grid-cols-3">
              <Text
                label="Title"
                value={p.title}
                onChange={(title) => set({ ...p, title })}
                max={160}
              />
              <Text
                label="Your role"
                value={p.role}
                onChange={(role) => set({ ...p, role })}
                max={120}
              />
              <Text
                label="Link"
                type="url"
                value={p.url}
                onChange={(url) => set({ ...p, url })}
                max={1000}
              />
              <div className="sm:col-span-3">
                <Area
                  label="Description"
                  value={p.description}
                  onChange={(description) => set({ ...p, description })}
                  max={1500}
                  rows={2}
                />
              </div>
              <div className="sm:col-span-3">
                <Chips
                  label="Tools and methods"
                  value={p.technologies}
                  onChange={(technologies) => set({ ...p, technologies })}
                  max={20}
                />
              </div>
            </div>
          )}
        />
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="font-semibold text-slate-900">
          Where you are and where you want to work
        </h3>
        <PlaceFields
          place={t.place}
          onChange={(place) => change({ place })}
          onCountry={(country) =>
            change((d) => ({ ...d, pay: d.pay ? payInCountry(d.pay, country) : d.pay }))
          }
        />
        <CountryList
          label="Countries you would like to work in"
          hint="optional"
          value={t.preferredCountries}
          onChange={(preferredCountries) => change({ preferredCountries })}
        />
        <Chips
          label="Cities you would like to work in"
          value={t.preferredCities}
          onChange={(preferredCities) => change({ preferredCities })}
          max={20}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Choice
            label="Remote work"
            value={t.remote}
            onChange={(remote) => change({ remote })}
            options={Object.entries(REMOTE_LABELS).map(([id, label]) => ({
              id: id as typeof t.remote,
              label,
            }))}
          />
          <div className="flex items-end pb-2">
            <Check
              label="Willing to relocate"
              checked={t.relocate}
              onChange={(relocate) => change({ relocate })}
            />
          </div>
        </div>
        <Pills
          label="Job Type Preference"
          options={EMPLOYMENT.map((id) => ({ id, label: EMPLOYMENT_LABELS[id] }))}
          chosen={t.jobTypes}
          onChange={(jobTypes) => change({ jobTypes })}
        />
        {t.pay ? (
          <div className="space-y-1">
            <PayFields
              legend="Salary Expectation"
              pay={t.pay}
              onChange={(pay) => change({ pay })}
            />
            <button
              type="button"
              onClick={() => change({ pay: undefined })}
              className="text-sm text-red-700 hover:underline"
            >
              Remove salary expectation
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() =>
              change({
                pay: payInCountry(
                  { kind: 'range', currency: 'USD', period: 'month', note: '' },
                  t.place.country,
                ),
              })
            }
            className="text-sm font-medium text-amber-800 hover:underline"
          >
            + Add a salary expectation
          </button>
        )}
        <Text
          label="Work eligibility"
          hint="optional, only if you want to say"
          value={t.workEligibility}
          onChange={(workEligibility) => change({ workEligibility })}
          placeholder="e.g. Right to work in the EU"
          max={300}
        />
        <Area
          label="Career interests"
          hint="optional"
          value={t.interests}
          onChange={(interests) => change({ interests })}
          max={500}
          rows={2}
        />
      </section>

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="font-semibold text-slate-900">Contact</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          <Text
            label="Contact Email"
            required
            type="email"
            value={t.email}
            onChange={(email) => change({ email })}
            placeholder="yourname@email.com"
            max={200}
          />
          <Text
            label="Phone"
            hint={
              t.place.country && dialCode(t.place.country)
                ? `starts +${dialCode(t.place.country)}`
                : 'with country code'
            }
            type="tel"
            value={t.phone}
            onChange={(phone) => change({ phone })}
            max={40}
          />
          <Text
            label="LinkedIn / Portfolio URL"
            type="url"
            value={t.link}
            onChange={(link) => change({ link })}
            placeholder="https://linkedin.com/in/yourname"
            max={500}
          />
        </div>
        <Check
          label="Show my contact details on my published profile"
          checked={t.showContact}
          onChange={(showContact) => change({ showContact })}
        />
      </section>
    </div>
  )
}
