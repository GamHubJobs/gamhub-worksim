/** "Help me write it": a few questions, then text put together from the answers. */
import { useState } from 'react'
import { inputClass, primaryButton, secondaryButton } from './labels'

export interface Question {
  key: string
  label: string
  placeholder?: string
  options?: string[]
  long?: boolean
}

export function Helper({
  title,
  questions,
  build,
  onUse,
  initial = {},
}: {
  title: string
  questions: Question[]
  build: (answers: Record<string, string>) => string
  onUse: (text: string) => void
  initial?: Record<string, string>
}) {
  const [open, setOpen] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>(initial)
  if (!open)
    return (
      <button
        type="button"
        onClick={() => {
          setAnswers(initial)
          setOpen(true)
        }}
        className="text-sm font-medium text-amber-800 hover:underline"
      >
        ✦ Help me write it
      </button>
    )
  const preview = build(answers)
  return (
    <div
      className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-3"
      role="group"
      aria-label={title}
    >
      <p className="text-sm font-semibold text-amber-900">{title}</p>
      <p className="text-xs text-amber-900">
        Answer what you can; empty answers are left out. The text is put together from
        your answers on this computer, and you can change it afterwards.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {questions.map((q) => (
          <label
            key={q.key}
            className={`block space-y-1 text-sm ${q.long ? 'sm:col-span-2' : ''}`}
          >
            <span className="font-medium text-slate-800">{q.label}</span>
            {q.options ? (
              <select
                value={answers[q.key] ?? ''}
                onChange={(e) => setAnswers({ ...answers, [q.key]: e.target.value })}
                className={inputClass}
              >
                {q.options.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={answers[q.key] ?? ''}
                placeholder={q.placeholder}
                onChange={(e) => setAnswers({ ...answers, [q.key]: e.target.value })}
                className={inputClass}
              />
            )}
          </label>
        ))}
      </div>
      <div
        className="rounded-md bg-white p-2 text-sm whitespace-pre-line text-slate-800 ring-1 ring-amber-200"
        data-testid="helper-preview"
      >
        {preview}
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            onUse(preview)
            setOpen(false)
          }}
          className={primaryButton}
        >
          Use this text
        </button>
        <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
          Cancel
        </button>
      </div>
    </div>
  )
}
