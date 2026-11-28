/**
 * Saving and loading GamHub Jobs records: each is a document of kind
 * 'recruit' in WorkSim's own database, on this computer. They belong to the
 * player, not to one career save (no owner), so every career sees them.
 */
import {
  createDocument,
  deleteDocument,
  listDocuments,
  updateDocument,
} from '../persistence/documentsRepo'
import type { WorkSimDatabase } from '../persistence/db'
import type { AnyDocument } from '../persistence/schemas'
import { TYPE_NAMES } from './describe'
import type { RecruitContent, RecruitType } from './schema'

export type RecruitDoc = Extract<AnyDocument, { kind: 'recruit' }>
export type RecordOf<T extends RecruitType> = RecruitDoc & {
  content: Extract<RecruitContent, { type: T }>
}

/** The file name: what the record is about, or what kind of record it is. */
export function titleOf(content: RecruitContent): string {
  const name =
    content.type === 'company'
      ? content.data.name
      : content.type === 'job'
        ? content.data.title
        : content.type === 'talent'
          ? content.data.name
          : content.type === 'cv'
            ? [content.data.fullname, content.data.target].filter(Boolean).join(' – ')
            : [content.data.jobTitle, content.data.company].filter(Boolean).join(' – ')
  const title = name.trim() || TYPE_NAMES[content.type]
  return title.length > 200 ? title.slice(0, 200) : title
}

export function isRecruit(doc: AnyDocument): doc is RecruitDoc {
  return doc.kind === 'recruit'
}

/** The player's records of one type, most recently changed first. */
export async function listRecords<T extends RecruitType>(
  type: T,
  database?: WorkSimDatabase,
): Promise<Array<RecordOf<T>>> {
  const all = await listDocuments(database)
  return all.filter((d): d is RecordOf<T> => isRecruit(d) && d.content.type === type)
}

/** All the player's records (one read of the database). */
export async function listAllRecords(database?: WorkSimDatabase): Promise<RecruitDoc[]> {
  return (await listDocuments(database)).filter(isRecruit)
}

export async function createRecord<T extends RecruitType>(
  content: Extract<RecruitContent, { type: T }>,
  database?: WorkSimDatabase,
): Promise<RecordOf<T>> {
  const doc = await createDocument(
    { kind: 'recruit', title: titleOf(content), content },
    database,
  )
  return doc as RecordOf<T>
}

export async function saveRecord<T extends RecruitType>(
  id: string,
  content: Extract<RecruitContent, { type: T }>,
  database?: WorkSimDatabase,
): Promise<RecordOf<T>> {
  const doc = await updateDocument(id, { title: titleOf(content), content }, database)
  return doc as RecordOf<T>
}

export function deleteRecord(id: string, database?: WorkSimDatabase): Promise<void> {
  return deleteDocument(id, database)
}

/** Deletes a company and every job it posted. Returns how many jobs went with it. */
export async function deleteCompany(
  id: string,
  database?: WorkSimDatabase,
): Promise<number> {
  const jobs = (await listRecords('job', database)).filter(
    (j) => j.content.data.companyId === id,
  )
  for (const job of jobs) await deleteDocument(job.id, database)
  await deleteDocument(id, database)
  return jobs.length
}
