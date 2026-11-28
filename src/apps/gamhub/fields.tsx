/** Form pieces shared by GamHub Jobs' portals and builders. */
import { useId, useState, type ReactNode } from 'react'
import {
  allCountries,
  divisionName,
  GAMBIA_REGIONS,
  GAMBIA_TOWNS,
} from '../../recruit/countries'
import { inputClass } from './labels'
import { allCurrencies, currencyName, PERIODS } from '../../recruit/money'
import { PictureError, readPicture } from '../../recruit/picture'
import type { Place } from '../../recruit/schema'
import type { z } from 'zod'
import type { PaySchema } from '../../recruit/schema'

type Pay = z.infer<typeof PaySchema>

export function Field({
  label,
  hint,
  required,
  children,
  id,
}: {
  label: string
  hint?: string
  required?: boolean
  children: ReactNode
  id: string
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-slate-800">
        {label}
        {required && <span className="text-red-700"> *</span>}
        {hint && <span className="ml-1 font-normal text-slate-500">({hint})</span>}
      </label>
      {children}
    </div>
  )
}

export function Text({
  label,
  value,
  onChange,
  hint,
  required,
  placeholder,
  type = 'text',
  max,
  list,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
  required?: boolean
  placeholder?: string
  type?: 'text' | 'email' | 'url' | 'tel' | 'date'
  max?: number
  list?: string[]
}) {
  const id = useId()
  const listId = `${id}-list`
  return (
    <Field label={label} hint={hint} required={required} id={id}>
      <input
        id={id}
        type={type}
        value={value}
        maxLength={max}
        placeholder={placeholder}
        list={list?.length ? listId : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
      {list?.length ? (
        <datalist id={listId}>
          {list.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      ) : null}
    </Field>
  )
}

export function Area({
  label,
  value,
  onChange,
  hint,
  required,
  placeholder,
  max,
  rows = 4,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  hint?: string
  required?: boolean
  placeholder?: string
  max: number
  rows?: number
}) {
  const id = useId()
  return (
    <Field label={label} hint={hint} required={required} id={id}>
      <textarea
        id={id}
        value={value}
        maxLength={max}
        rows={rows}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
      <p className="text-right text-xs text-slate-500" aria-live="polite">
        {value.length} / {max}
      </p>
    </Field>
  )
}

export function Choice<T extends string>({
  label,
  value,
  onChange,
  options,
  hint,
  required,
  empty,
}: {
  label: string
  value: T
  onChange: (v: NoInfer<T>) => void
  options: ReadonlyArray<{ id: NoInfer<T>; label: string }> | ReadonlyArray<NoInfer<T>>
  hint?: string
  required?: boolean
  /** A first, empty choice ("Select industry"). */
  empty?: string
}) {
  const id = useId()
  const opts = options.map((o) => (typeof o === 'string' ? { id: o, label: o } : o))
  return (
    <Field label={label} hint={hint} required={required} id={id}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className={inputClass}
      >
        {empty !== undefined && <option value="">{empty}</option>}
        {opts.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  )
}

export function Check({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-slate-800">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-amber-600"
      />
      {label}
    </label>
  )
}

/** Choices shown as pills (several may be chosen). */
export function Pills<T extends string>({
  label,
  options,
  chosen,
  onChange,
  single,
}: {
  label: string
  options: ReadonlyArray<{ id: NoInfer<T>; label: string }>
  chosen: readonly T[]
  onChange: (v: NoInfer<T>[]) => void
  single?: boolean
}) {
  return (
    <fieldset className="space-y-1">
      <legend className="text-sm font-medium text-slate-800">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = chosen.includes(o.id)
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() =>
                onChange(
                  single
                    ? [o.id]
                    : on
                      ? chosen.filter((c) => c !== o.id)
                      : [...chosen, o.id],
                )
              }
              className={`rounded-full px-3 py-1 text-sm ring-1 ${
                on
                  ? 'bg-amber-600 text-white ring-amber-600'
                  : 'bg-white text-slate-700 ring-slate-300 hover:ring-amber-500'
              }`}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

const COUNTRIES = () => allCountries()

export function CountrySelect({
  label,
  value,
  onChange,
  required,
  empty = 'Select country',
  hint,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  empty?: string
  hint?: string
}) {
  const id = useId()
  return (
    <Field label={label} required={required} id={id} hint={hint}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      >
        <option value="">{empty}</option>
        {COUNTRIES().map((c) => (
          <option key={c.code} value={c.code}>
            {c.name}
          </option>
        ))}
      </select>
    </Field>
  )
}

/** Several countries: a list with a picker to add more. */
export function CountryList({
  label,
  value,
  onChange,
  hint,
}: {
  label: string
  value: string[]
  onChange: (v: string[]) => void
  hint?: string
}) {
  const id = useId()
  const names = new Map(COUNTRIES().map((c) => [c.code, c.name]))
  return (
    <Field label={label} id={id} hint={hint}>
      <div className="flex flex-wrap gap-1.5" data-testid="country-list">
        {value.map((code) => (
          <span
            key={code}
            className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-sm text-amber-900 ring-1 ring-amber-200"
          >
            {names.get(code) ?? code}
            <button
              type="button"
              aria-label={`Remove ${names.get(code) ?? code}`}
              onClick={() => onChange(value.filter((c) => c !== code))}
              className="text-amber-800 hover:text-red-700"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <select
        id={id}
        value=""
        onChange={(e) => {
          if (e.target.value && !value.includes(e.target.value))
            onChange([...value, e.target.value])
        }}
        className={inputClass}
      >
        <option value="">Add a country…</option>
        {COUNTRIES()
          .filter((c) => !value.includes(c.code))
          .map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
      </select>
    </Field>
  )
}

export function CurrencySelect({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  const id = useId()
  return (
    <Field label={label} id={id}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      >
        {allCurrencies().map((c) => (
          <option key={c} value={c}>
            {c} – {currencyName(c)}
          </option>
        ))}
      </select>
    </Field>
  )
}

/** Country, its region (named as that country names it), city and address. */
export function PlaceFields({
  place,
  onChange,
  required,
  address,
  onCountry,
}: {
  place: Place
  onChange: (p: Place) => void
  required?: boolean
  address?: boolean
  /** Told when the country changes (e.g. to suggest its currency). */
  onCountry?: (code: string) => void
}) {
  const gm = place.country === 'GM'
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <CountrySelect
        label="Country"
        value={place.country}
        required={required}
        onChange={(country) => {
          onChange({ ...place, country })
          onCountry?.(country)
        }}
      />
      <Text
        label={place.country ? divisionName(place.country) : 'Region / state / province'}
        value={place.region}
        onChange={(region) => onChange({ ...place, region })}
        list={gm ? GAMBIA_REGIONS : undefined}
        max={120}
      />
      <Text
        label="City or town"
        value={place.city}
        onChange={(city) => onChange({ ...place, city })}
        list={gm ? GAMBIA_TOWNS : undefined}
        max={120}
      />
      {address && (
        <div className="sm:col-span-3">
          <Text
            label="Address"
            hint="optional"
            value={place.address}
            onChange={(a) => onChange({ ...place, address: a })}
            max={300}
          />
        </div>
      )}
    </div>
  )
}

const num = (v: string) => {
  const n = Number(v.replace(/[\s,]/g, ''))
  return v.trim() === '' || !Number.isFinite(n) || n < 0 ? undefined : n
}

/** A salary: a range, negotiable, or not disclosed, in any currency and period. */
export function PayFields({
  pay,
  onChange,
  legend = 'Salary / Compensation',
}: {
  pay: Pay
  onChange: (p: Pay) => void
  legend?: string
}) {
  return (
    <fieldset className="space-y-3 rounded-lg border border-slate-200 p-3">
      <legend className="px-1 text-sm font-medium text-slate-800">{legend}</legend>
      <Pills
        label="How it is given"
        single
        options={[
          { id: 'range', label: 'Amount or range' },
          { id: 'negotiable', label: 'Negotiable' },
          { id: 'undisclosed', label: 'Not disclosed' },
        ]}
        chosen={[pay.kind]}
        onChange={([kind]) => onChange({ ...pay, kind })}
      />
      {pay.kind === 'range' && (
        <div className="grid gap-3 sm:grid-cols-4">
          <CurrencySelect
            label="Currency"
            value={pay.currency}
            onChange={(currency) => onChange({ ...pay, currency })}
          />
          <Text
            label="From"
            value={pay.min === undefined ? '' : String(pay.min)}
            onChange={(v) => onChange({ ...pay, min: num(v) })}
            placeholder="e.g. 25000"
          />
          <Text
            label="To"
            hint="optional"
            value={pay.max === undefined ? '' : String(pay.max)}
            onChange={(v) => onChange({ ...pay, max: num(v) })}
            placeholder="e.g. 35000"
          />
          <Choice
            label="Per"
            value={pay.period}
            onChange={(period) => onChange({ ...pay, period })}
            options={PERIODS.map((p) => ({ id: p.id, label: p.label }))}
          />
        </div>
      )}
      <Text
        label="In words"
        hint="optional"
        value={pay.note}
        onChange={(note) => onChange({ ...pay, note })}
        placeholder="e.g. Grade D of the pay scale, plus allowances"
        max={200}
      />
    </fieldset>
  )
}

/** A picture: choose, preview and remove (re-drawn small, see recruit/picture). */
export function PictureField({
  label,
  value,
  onChange,
  kind,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  kind: 'logo' | 'photo'
}) {
  const id = useId()
  const [error, setError] = useState<string | null>(null)
  return (
    <Field label={label} hint="optional" id={id}>
      <div className="flex items-center gap-3">
        {value ? (
          <img
            src={value}
            alt=""
            className={`h-14 w-14 bg-white object-cover ring-1 ring-slate-200 ${kind === 'photo' ? 'rounded-full' : 'rounded-md object-contain'}`}
          />
        ) : (
          <span className="flex h-14 w-14 items-center justify-center rounded-md bg-slate-100 text-xs text-slate-500 ring-1 ring-slate-200">
            None
          </span>
        )}
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            try {
              onChange(await readPicture(file, kind))
              setError(null)
            } catch (err) {
              setError(
                err instanceof PictureError
                  ? err.message
                  : 'That picture could not be used.',
              )
            }
          }}
          className="text-sm text-slate-700 file:mr-2 file:rounded-md file:border-0 file:bg-slate-100 file:px-2 file:py-1 file:text-sm"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-sm text-red-700 hover:underline"
          >
            Remove
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </Field>
  )
}

/** Short items (skills, benefits): typed and added with Enter, removed with ×. */
export function Chips({
  label,
  value,
  onChange,
  placeholder,
  max = 40,
  suggestions,
}: {
  label: string
  value: string[]
  onChange: (v: string[]) => void
  placeholder?: string
  max?: number
  suggestions?: string[]
}) {
  const id = useId()
  const [draft, setDraft] = useState('')
  const add = (text: string) => {
    const t = text.trim().slice(0, 60)
    if (t && !value.includes(t) && value.length < max) onChange([...value, t])
    setDraft('')
  }
  return (
    <Field label={label} id={id}>
      <div className="flex flex-wrap gap-1.5">
        {value.map((s) => (
          <span
            key={s}
            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-sm text-slate-800 ring-1 ring-slate-200"
          >
            {s}
            <button
              type="button"
              aria-label={`Remove ${s}`}
              onClick={() => onChange(value.filter((x) => x !== s))}
              className="text-slate-500 hover:text-red-700"
            >
              ×
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          id={id}
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault()
              add(draft)
            }
          }}
          className={inputClass}
        />
        <button
          type="button"
          onClick={() => add(draft)}
          className="rounded-md bg-slate-100 px-3 text-sm font-medium text-slate-800 ring-1 ring-slate-300 hover:bg-slate-200"
        >
          Add
        </button>
      </div>
      {suggestions && suggestions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {suggestions
            .filter((s) => !value.includes(s))
            .map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => add(s)}
                className="rounded-full px-2 py-0.5 text-xs text-slate-600 ring-1 ring-slate-200 hover:bg-amber-50"
              >
                + {s}
              </button>
            ))}
        </div>
      )}
    </Field>
  )
}

/** A list of entries (work history, education…), each removable, with "+ Add". */
export function Repeat<T>({
  label,
  items,
  onChange,
  blank,
  addLabel,
  render,
  max,
  itemName,
}: {
  label: string
  items: T[]
  onChange: (v: T[]) => void
  blank: () => T
  addLabel: string
  render: (item: T, set: (next: T) => void, index: number) => ReactNode
  max: number
  itemName: string
}) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold text-slate-900">{label}</legend>
      {items.map((item, i) => (
        <div
          key={i}
          className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {itemName} {i + 1}
            </span>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                disabled={i === 0}
                onClick={() => {
                  const next = [...items]
                  ;[next[i - 1], next[i]] = [next[i], next[i - 1]]
                  onChange(next)
                }}
                aria-label={`Move ${itemName.toLowerCase()} ${i + 1} up`}
                className="text-slate-600 hover:underline disabled:opacity-40"
              >
                ↑ Up
              </button>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="text-red-700 hover:underline"
              >
                ✕ Remove
              </button>
            </div>
          </div>
          {render(item, (next) => onChange(items.map((x, j) => (j === i ? next : x))), i)}
        </div>
      ))}
      {items.length < max && (
        <button
          type="button"
          onClick={() => onChange([...items, blank()])}
          className="rounded-md px-3 py-1.5 text-sm font-medium text-amber-800 ring-1 ring-amber-300 hover:bg-amber-50"
        >
          + {addLabel}
        </button>
      )}
    </fieldset>
  )
}

/** A button that asks before doing something that cannot be undone. */
export function ConfirmButton({
  label,
  question,
  onConfirm,
  className,
}: {
  label: string
  question: string
  onConfirm: () => void
  className?: string
}) {
  const [asking, setAsking] = useState(false)
  if (!asking)
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className={className ?? 'text-sm font-medium text-red-700 hover:underline'}
      >
        {label}
      </button>
    )
  return (
    <span
      role="alertdialog"
      aria-label={question}
      className="inline-flex flex-wrap items-center gap-2 text-sm"
    >
      <span className="text-slate-800">{question}</span>
      <button
        type="button"
        onClick={() => {
          setAsking(false)
          onConfirm()
        }}
        className="rounded-md bg-red-700 px-2.5 py-1 font-medium text-white hover:bg-red-800"
      >
        Yes, {label.toLowerCase()}
      </button>
      <button
        type="button"
        onClick={() => setAsking(false)}
        className="rounded-md px-2.5 py-1 text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50"
      >
        Cancel
      </button>
    </span>
  )
}

export function SaveStatus({ text, state }: { text: string; state: string }) {
  return (
    <span
      data-testid="gamhub-save"
      data-state={state}
      role="status"
      className={`text-xs ${state === 'error' ? 'text-red-700' : 'text-slate-500'}`}
    >
      {text}
    </span>
  )
}
