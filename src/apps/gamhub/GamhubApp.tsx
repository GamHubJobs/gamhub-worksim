/**
 * GamHub Jobs on the work computer: Job Search, Companies, the Talent Board,
 * the Employer Portal, the player's talent profile, the CV Builder and Cover
 * Letters, all as in GamHub Jobs v94, all free, and all kept on this computer
 * in WorkSim's own save (see src/recruit).
 */
import { useMemo, useState } from 'react'
import { careerAssignments, isPassed, type ProfileData } from '../../game/career'
import type { Practice } from '../../recruit/cv'
import { buildBoards } from '../../recruit/board'
import { letterFor } from '../../recruit/letter'
import { createRecord, type RecordOf } from '../../recruit/repo'
import { cvFromTalent } from '../../recruit/cv'
import { CompaniesBoard, JobsBoard, TalentBoard } from './Boards'
import { CvBuilder } from './CvBuilder'
import { EmployerPortal } from './Employer'
import { today as todayIso } from './labels'
import { LetterBuilder } from './LetterBuilder'
import { MyProfile } from './MyProfile'
import { useAllRecords } from './useRecords'
import { CompanyPage, JobPage, TalentPage } from './views'

export type GamhubSection =
  'jobs' | 'companies' | 'talent' | 'employer' | 'profile' | 'cv' | 'letters'

const NAV: Array<{ id: GamhubSection; label: string }> = [
  { id: 'jobs', label: 'Job Search' },
  { id: 'companies', label: 'Companies' },
  { id: 'talent', label: 'Talent Board' },
  { id: 'employer', label: 'Employer Portal' },
  { id: 'profile', label: 'My Profile' },
  { id: 'cv', label: 'CV Builder' },
  { id: 'letters', label: 'Cover Letter' },
]

type Detail = { kind: 'job' | 'company' | 'talent'; key: string } | null

export function GamhubApp({ profile }: { profile: ProfileData }) {
  const { records, error, reload } = useAllRecords()
  const [section, setSection] = useState<GamhubSection>('jobs')
  const [detail, setDetail] = useState<Detail>(null)
  const [openCv, setOpenCv] = useState<string | null>(null)
  const [openLetter, setOpenLetter] = useState<string | null>(null)
  const today = todayIso()

  const boards = useMemo(() => buildBoards(records ?? []), [records])
  const practice: Practice = useMemo(
    () => ({
      facts: {
        name: profile.name,
        careerId: profile.careerId,
        skills: profile.skills,
        tasksPassed: careerAssignments(profile.careerId)
          .filter((a) => {
            const p = profile.assignments[a.id]
            return !!p && isPassed(a, p)
          })
          .map((a) => a.title),
      },
    }),
    [profile.name, profile.careerId, profile.skills, profile.assignments],
  )

  if (error)
    return (
      <p role="alert" className="m-6 rounded-md bg-red-50 p-4 text-sm text-red-800">
        GamHub Jobs could not read its records: {error}
      </p>
    )
  if (!records) return <p className="p-6 text-sm text-slate-500">Opening GamHub Jobs…</p>

  const of = <T extends 'company' | 'job' | 'talent' | 'cv' | 'letter'>(type: T) =>
    records.filter((r): r is RecordOf<T> => r.content.type === type)
  const talent = of('talent')[0] ?? null
  const cvs = of('cv')
  const letters = of('letter')

  const go = (s: GamhubSection) => {
    setSection(s)
    setDetail(null)
  }
  const openJob = (key: string) => {
    setSection('jobs')
    setDetail({ kind: 'job', key })
  }
  const openCompany = (key: string) => {
    setSection('companies')
    setDetail({ kind: 'company', key })
  }
  const letterForJob = async (key: string) => {
    const job = boards.jobs.find((j) => j.key === key) ?? null
    const cv = cvs[0]
    const doc = await createRecord({
      type: 'letter',
      data: letterFor(cv ? { id: cv.id, cv: cv.content.data } : null, job),
    })
    await reload()
    setOpenLetter(doc.id)
    go('letters')
  }
  const cvFromProfile = async (id: string) => {
    await reload()
    const fresh = of('talent').find((t) => t.id === id)
    const doc = await createRecord({
      type: 'cv',
      data: cvFromTalent(fresh?.content.data ?? talent?.content.data ?? null),
    })
    await reload()
    setOpenCv(doc.id)
    go('cv')
  }

  let body: React.ReactNode
  const job =
    detail?.kind === 'job' ? boards.jobs.find((j) => j.key === detail.key) : undefined
  const company =
    detail?.kind === 'company'
      ? boards.companies.find((c) => c.key === detail.key)
      : undefined
  const person =
    detail?.kind === 'talent'
      ? boards.talent.find((t) => t.key === detail.key)
      : undefined
  if (job)
    body = (
      <JobPage
        entry={job}
        today={today}
        onBack={() => setDetail(null)}
        onCompany={job.company ? () => openCompany(job.company!.key) : undefined}
        onLetter={() => void letterForJob(job.key)}
      />
    )
  else if (company)
    body = (
      <CompanyPage
        entry={company}
        jobs={boards.jobs.filter((j) => j.company?.key === company.key)}
        today={today}
        onBack={() => setDetail(null)}
        onJob={openJob}
      />
    )
  else if (person) body = <TalentPage entry={person} onBack={() => setDetail(null)} />
  else if (section === 'jobs')
    body = (
      <JobsBoard
        boards={boards}
        today={today}
        homeCountry={talent?.content.data.place.country ?? ''}
        onOpen={openJob}
      />
    )
  else if (section === 'companies')
    body = <CompaniesBoard boards={boards} today={today} onOpen={openCompany} />
  else if (section === 'talent')
    body = (
      <TalentBoard
        boards={boards}
        onOpen={(key) => setDetail({ kind: 'talent', key })}
        onPost={() => go('profile')}
      />
    )
  else if (section === 'employer')
    body = (
      <EmployerPortal
        records={records}
        today={today}
        onChanged={reload}
        onViewJob={openJob}
        onViewCompany={openCompany}
      />
    )
  else if (section === 'profile')
    body = (
      <MyProfile
        profile={talent}
        playerName={profile.name}
        onChanged={reload}
        onMakeCv={(id) => void cvFromProfile(id)}
      />
    )
  else if (section === 'cv')
    body = (
      <CvBuilder
        cvs={cvs}
        profile={talent}
        practice={practice}
        open={openCv}
        onOpen={setOpenCv}
        onChanged={reload}
      />
    )
  else
    body = (
      <LetterBuilder
        letters={letters}
        cvs={cvs}
        jobs={boards.jobs}
        open={openLetter}
        onOpen={setOpenLetter}
        onChanged={reload}
      />
    )

  return (
    <div className="flex h-full flex-col bg-slate-50" data-testid="gamhub-app">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-[#0f1b2d] px-4 py-2">
        <p className="text-lg font-extrabold tracking-tight text-white">
          GamHub <span className="text-[#C89B3C]">Jobs</span>
        </p>
        <nav aria-label="GamHub Jobs" className="flex flex-wrap gap-1">
          {NAV.map((n) => (
            <button
              key={n.id}
              type="button"
              aria-current={section === n.id && !detail ? 'page' : undefined}
              onClick={() => go(n.id)}
              className={`rounded-md px-2.5 py-1 text-sm ${
                section === n.id
                  ? 'bg-[#C89B3C] font-semibold text-[#0f1b2d]'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {n.label}
            </button>
          ))}
        </nav>
        <span className="ml-auto text-xs text-slate-400">
          Free · kept on this computer
        </span>
      </header>
      <main className="min-h-0 flex-1 overflow-auto p-4">{body}</main>
    </div>
  )
}
