/**
 * GamHub Jobs' records in the app: all of them loaded once (and again after
 * a change), and one record being edited, saved automatically a moment after
 * each change, before a backup, and when the editor closes.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAppServices } from '../../app/services'
import { listAllRecords, saveRecord, type RecruitDoc } from '../../recruit/repo'
import type { RecruitContent, RecruitType } from '../../recruit/schema'

export function useAllRecords() {
  const [records, setRecords] = useState<RecruitDoc[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(
    () =>
      listAllRecords().then(
        (all) => ({ all, error: null }),
        (e: unknown) => ({
          all: null,
          error: e instanceof Error ? e.message : String(e),
        }),
      ),
    [],
  )
  const reload = useCallback(async () => {
    const { all, error: problem } = await load()
    if (all) setRecords(all)
    setError(problem)
  }, [load])
  useEffect(() => {
    let active = true
    void load().then(({ all, error: problem }) => {
      if (!active) return
      if (all) setRecords(all)
      setError(problem)
    })
    return () => {
      active = false
    }
  }, [load])
  return { records, error, reload }
}

export type SaveState = 'saved' | 'saving' | 'unsaved' | 'error'

const SAVE_DELAY = 600

/**
 * Edits one record. `change` updates what is shown at once; the record is
 * saved shortly afterwards. `onSaved` lets the app refresh its boards.
 */
export function useRecordEditor<D>(
  record: { id: string; content: { type: RecruitType; data: D } },
  onSaved: () => void,
) {
  const { registerFlush, onSaved: firstSave } = useAppServices()
  const [data, setData] = useState<D>(() => record.content.data)
  const [state, setState] = useState<SaveState>('saved')
  const pending = useRef<{ data: D } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const saving = useRef<Promise<boolean> | null>(null)
  const saved = useRef(onSaved)
  useEffect(() => {
    saved.current = onSaved
  })
  const { id } = record
  const { type } = record.content

  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) {
      clearTimeout(timer.current)
      timer.current = null
    }
    if (saving.current) await saving.current
    const next = pending.current
    if (!next) return true
    pending.current = null
    setState('saving')
    const run = (async () => {
      try {
        await saveRecord(id, { type, data: next.data } as RecruitContent)
        if (!pending.current) setState('saved')
        saved.current()
        firstSave()
        return true
      } catch {
        pending.current ??= next
        setState('error')
        return false
      }
    })()
    saving.current = run
    const ok = await run
    saving.current = null
    return ok
  }, [id, type, firstSave])

  useEffect(() => registerFlush(flush), [registerFlush, flush])
  // Save what is left when the editor closes.
  useEffect(() => () => void flush(), [flush])

  const change = useCallback(
    (update: Partial<D> | ((d: D) => D)) => {
      setData((current) => {
        const next =
          typeof update === 'function' ? update(current) : { ...current, ...update }
        pending.current = { data: next }
        return next
      })
      setState('unsaved')
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void flush(), SAVE_DELAY)
    },
    [flush],
  )

  return { data, change, state, flush }
}

export const SAVE_TEXT: Record<SaveState, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  unsaved: 'Unsaved changes',
  error: 'Could not save. Your changes are kept here; try again.',
}
