/**
 * Salaries in GamHub Jobs: always in the currency the employer (or the
 * candidate) chose, as they wrote it. Amounts are never converted between
 * currencies, so a salary in dalasis stays in dalasis.
 */

export type PayPeriod = 'hour' | 'day' | 'week' | 'month' | 'year'

export const PERIODS: Array<{ id: PayPeriod; label: string; per: string }> = [
  { id: 'hour', label: 'Hourly', per: 'hour' },
  { id: 'day', label: 'Daily', per: 'day' },
  { id: 'week', label: 'Weekly', per: 'week' },
  { id: 'month', label: 'Monthly', per: 'month' },
  { id: 'year', label: 'Annual', per: 'year' },
]

/** Used when the browser cannot list currencies itself. */
const COMMON = [
  'GMD',
  'USD',
  'EUR',
  'GBP',
  'NGN',
  'GHS',
  'XOF',
  'XAF',
  'ZAR',
  'KES',
  'UGX',
  'TZS',
  'SLE',
  'LRD',
  'GNF',
  'CAD',
  'AUD',
  'AED',
  'SAR',
  'INR',
  'CNY',
  'JPY',
  'CHF',
  'SEK',
]

let currencies: string[] | undefined

/** Every ISO 4217 currency the browser knows, Dalasi first, then by code. */
export function allCurrencies(): string[] {
  if (currencies) return currencies
  let list: string[] = []
  try {
    list = Intl.supportedValuesOf('currency')
  } catch {
    list = []
  }
  const set = new Set([...COMMON, ...list])
  currencies = ['GMD', ...[...set].filter((c) => c !== 'GMD').sort()]
  return currencies
}

let names: Intl.DisplayNames | null | undefined

/** "GMD" → "Gambian Dalasi". */
export function currencyName(code: string): string {
  if (names === undefined) {
    try {
      names = new Intl.DisplayNames(['en'], { type: 'currency' })
    } catch {
      names = null
    }
  }
  try {
    return names?.of(code) ?? code
  } catch {
    return code
  }
}

export function isCurrency(code: string): boolean {
  return /^[A-Z]{3}$/.test(code)
}

/** An amount in its own currency, with the code shown ("GMD 25,000"). */
export function money(amount: number, currency: string, locale = 'en-GB'): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      currencyDisplay: 'code',
      maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    })
      .format(amount)
      .replace(/ /g, ' ')
  } catch {
    return `${currency} ${amount.toLocaleString(locale)}`
  }
}

export type SalaryKind = 'range' | 'negotiable' | 'undisclosed'

export interface Pay {
  kind: SalaryKind
  currency: string
  min?: number
  max?: number
  period: PayPeriod
  /** The employer's own words, when there are no figures ("Grade D of the pay scale"). */
  note?: string
}

/** How a salary is shown: "GMD 25,000 – 35,000 / month", "Negotiable", … */
export function payText(pay: Pay, locale = 'en-GB'): string {
  if (pay.kind === 'negotiable')
    return pay.note ? `Negotiable (${pay.note})` : 'Negotiable'
  if (pay.kind === 'undisclosed') return pay.note || 'Not disclosed'
  const per = PERIODS.find((p) => p.id === pay.period)?.per ?? pay.period
  const { min, max, currency } = pay
  if (min !== undefined && max !== undefined && max !== min) {
    const high = new Intl.NumberFormat(locale, {
      maximumFractionDigits: Number.isInteger(max) ? 0 : 2,
    }).format(max)
    return `${money(min, currency, locale)} – ${high} / ${per}`
  }
  const one = min ?? max
  if (one === undefined) return pay.note || 'Not disclosed'
  return `${min === undefined ? 'Up to ' : max === undefined ? 'From ' : ''}${money(one, currency, locale)} / ${per}`
}

/**
 * Whether a salary reaches at least `amount` in the same currency and
 * period. Salaries in other currencies or periods are not compared (they are
 * never converted), so they do not match a minimum.
 */
export function paysAtLeast(
  pay: Pay,
  amount: number,
  currency: string,
  period: PayPeriod,
): boolean {
  if (pay.kind !== 'range' || pay.currency !== currency || pay.period !== period)
    return false
  const top = pay.max ?? pay.min
  return top !== undefined && top >= amount
}
