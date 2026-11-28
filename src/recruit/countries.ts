/**
 * Countries for GamHub Jobs: every country (ISO 3166-1 alpha-2, shared with
 * Real Jobs), its international calling code, the currency most salaries
 * there are paid in (ISO 4217, only a suggestion: any currency can be
 * chosen), and what the country calls its first-level divisions.
 */
import { COUNTRY_CODES, countryList, countryName } from '../jobs/geo'

export { countryName }

/** "code dial currency", one country per entry. */
const FACTS = `
DZ 213 DZD|AO 244 AOA|BJ 229 XOF|BW 267 BWP|BF 226 XOF|BI 257 BIF|CV 238 CVE|CM 237 XAF|
CF 236 XAF|TD 235 XAF|KM 269 KMF|CG 242 XAF|CD 243 CDF|CI 225 XOF|DJ 253 DJF|EG 20 EGP|
GQ 240 XAF|ER 291 ERN|SZ 268 SZL|ET 251 ETB|GA 241 XAF|GM 220 GMD|GH 233 GHS|GN 224 GNF|
GW 245 XOF|KE 254 KES|LS 266 LSL|LR 231 LRD|LY 218 LYD|MG 261 MGA|MW 265 MWK|ML 223 XOF|
MR 222 MRU|MU 230 MUR|MA 212 MAD|MZ 258 MZN|NA 264 NAD|NE 227 XOF|NG 234 NGN|RW 250 RWF|
ST 239 STN|SN 221 XOF|SC 248 SCR|SL 232 SLE|SO 252 SOS|ZA 27 ZAR|SS 211 SSP|SD 249 SDG|
TZ 255 TZS|TG 228 XOF|TN 216 TND|UG 256 UGX|ZM 260 ZMW|ZW 263 ZWG|
AL 355 ALL|AD 376 EUR|AT 43 EUR|BY 375 BYN|BE 32 EUR|BA 387 BAM|BG 359 EUR|HR 385 EUR|
CY 357 EUR|CZ 420 CZK|DK 45 DKK|EE 372 EUR|FI 358 EUR|FR 33 EUR|DE 49 EUR|GR 30 EUR|
HU 36 HUF|IS 354 ISK|IE 353 EUR|IT 39 EUR|XK 383 EUR|LV 371 EUR|LI 423 CHF|LT 370 EUR|
LU 352 EUR|MT 356 EUR|MD 373 MDL|MC 377 EUR|ME 382 EUR|NL 31 EUR|MK 389 MKD|NO 47 NOK|
PL 48 PLN|PT 351 EUR|RO 40 RON|RU 7 RUB|SM 378 EUR|RS 381 RSD|SK 421 EUR|SI 386 EUR|
ES 34 EUR|SE 46 SEK|CH 41 CHF|UA 380 UAH|GB 44 GBP|VA 39 EUR|
AE 971 AED|BH 973 BHD|IL 972 ILS|IQ 964 IQD|IR 98 IRR|JO 962 JOD|KW 965 KWD|LB 961 LBP|
OM 968 OMR|PS 970 ILS|QA 974 QAR|SA 966 SAR|SY 963 SYP|TR 90 TRY|YE 967 YER|
AF 93 AFN|AM 374 AMD|AZ 994 AZN|BD 880 BDT|BT 975 BTN|BN 673 BND|KH 855 KHR|CN 86 CNY|
GE 995 GEL|HK 852 HKD|IN 91 INR|ID 62 IDR|JP 81 JPY|KZ 7 KZT|KG 996 KGS|LA 856 LAK|
MO 853 MOP|MY 60 MYR|MV 960 MVR|MN 976 MNT|MM 95 MMK|NP 977 NPR|KP 850 KPW|PK 92 PKR|
PH 63 PHP|SG 65 SGD|KR 82 KRW|LK 94 LKR|TW 886 TWD|TJ 992 TJS|TH 66 THB|TL 670 USD|
TM 993 TMT|UZ 998 UZS|VN 84 VND|
US 1 USD|CA 1 CAD|
MX 52 MXN|GT 502 GTQ|BZ 501 BZD|SV 503 USD|HN 504 HNL|NI 505 NIO|CR 506 CRC|PA 507 USD|
CU 53 CUP|DO 1 DOP|HT 509 HTG|JM 1 JMD|TT 1 TTD|BS 1 BSD|BB 1 BBD|AG 1 XCD|DM 1 XCD|
GD 1 XCD|KN 1 XCD|LC 1 XCD|VC 1 XCD|AR 54 ARS|BO 591 BOB|BR 55 BRL|CL 56 CLP|CO 57 COP|
EC 593 USD|GY 592 GYD|PY 595 PYG|PE 51 PEN|SR 597 SRD|UY 598 UYU|VE 58 VES|PR 1 USD|
AU 61 AUD|NZ 64 NZD|FJ 679 FJD|PG 675 PGK|WS 685 WST|TO 676 TOP|VU 678 VUV|SB 677 SBD|
KI 686 AUD|FM 691 USD|MH 692 USD|NR 674 AUD|PW 680 USD|TV 688 AUD
`

interface Facts {
  dial: string
  currency: string
}

const BY_CODE = new Map<string, Facts>()
for (const entry of FACTS.split('|')) {
  const [code, dial, currency] = entry.trim().split(/\s+/)
  if (code && dial && currency) BY_CODE.set(code, { dial, currency })
}

/** All countries, by name: for every country choice in GamHub Jobs. */
export function allCountries(): Array<{ code: string; name: string }> {
  return countryList()
}

export function isCountry(code: string): boolean {
  return COUNTRY_CODES.includes(code)
}

/** The international calling code, without "+" ("GM" → "220"); '' if not known. */
export function dialCode(country: string): string {
  return BY_CODE.get(country.toUpperCase())?.dial ?? ''
}

/** The currency salaries are usually given in there; a suggestion only. */
export function usualCurrency(country: string): string {
  return BY_CODE.get(country.toUpperCase())?.currency ?? 'USD'
}

/** What a country calls its first-level division, for the location form. */
const DIVISION: Record<string, string> = {
  US: 'State',
  NG: 'State',
  IN: 'State',
  AU: 'State',
  MX: 'State',
  BR: 'State',
  DE: 'State',
  MY: 'State',
  SS: 'State',
  SD: 'State',
  VE: 'State',
  CA: 'Province',
  ZA: 'Province',
  CN: 'Province',
  AR: 'Province',
  PH: 'Province',
  SL: 'Province',
  PK: 'Province',
  NL: 'Province',
  ES: 'Province',
  KE: 'County',
  GB: 'County',
  IE: 'County',
  LR: 'County',
  AE: 'Emirate',
  JP: 'Prefecture',
  CH: 'Canton',
  GM: 'Region',
  GH: 'Region',
  SN: 'Region',
  FR: 'Region',
  IT: 'Region',
  GN: 'Region',
  ML: 'Region',
  TZ: 'Region',
  UG: 'District',
  BD: 'Division',
}

export function divisionName(country: string): string {
  return DIVISION[country.toUpperCase()] ?? 'Region / state / province'
}

/** Suggestions for The Gambia (any other place can be typed). */
export const GAMBIA_REGIONS = [
  'Banjul',
  'Kanifing',
  'West Coast Region',
  'Lower River Region',
  'North Bank Region',
  'Central River Region',
  'Upper River Region',
]

export const GAMBIA_TOWNS = [
  'Banjul',
  'Serrekunda',
  'Bakau',
  'Fajara',
  'Kololi',
  'Kotu',
  'Kairaba Avenue',
  'Bijilo',
  'Brusubi',
  'Brikama',
  'Kanifing',
  'Lamin',
  'Westfield',
  'Bereto',
  'Farafenni',
  'Soma',
  'Janjanbureh',
  'Basse',
]

/** A phone number with its country's calling code in front, if it has none. */
export function internationalPhone(phone: string, country: string): string {
  const p = phone.trim()
  if (!p || p.startsWith('+') || p.startsWith('00')) return p
  const dial = dialCode(country)
  return dial ? `+${dial} ${p.replace(/^0+/, '')}` : p
}
