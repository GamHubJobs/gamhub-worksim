/**
 * CVs and cover letters as PDF files, laid out like GamHub Jobs' own: the
 * name in the theme's colour over a thin rule, uppercase section headings
 * with a line beneath, entries with the date on the right, bullets, and
 * skills in three columns. Text is real PDF text (selectable, readable by
 * applicant tracking systems). Made on this computer with jsPDF, loaded only
 * when a PDF is made.
 *
 * The standard PDF fonts cover Western European letters only. Other letters
 * (Arabic, Chinese, …) are reported, and the player can print the document
 * from the browser instead ("Print / Save as PDF"), which keeps every letter.
 */
import { safeText } from '../export/pdf/writer'
import type { CvLayout } from './cv'
import { LETTER_THEMES, type LetterLayout } from './letter'
import type { Cv, Letter } from './schema'

export const CV_THEME_COLOURS: Record<
  Cv['theme'],
  { label: string; accent: string; rule: string }
> = {
  classic: { label: 'Classic', accent: '#1f3a5f', rule: '#2f5d9a' },
  minimal: { label: 'Minimal', accent: '#222222', rule: '#555555' },
  bold: { label: 'Bold', accent: '#b03a2e', rule: '#c0392b' },
  elegant: { label: 'Elegant', accent: '#5a3e2b', rule: '#8b6347' },
}

const SIZES = { a4: [210, 297], letter: [215.9, 279.4] } as const
const MARGIN = 17
const PT = 0.3528 // mm per point

/** Letters the standard PDF fonts cannot show (so the player can be told). */
export function unprintable(texts: string[]): string[] {
  const out = new Set<string>()
  for (const t of texts)
    for (const ch of t) if (ch !== '?' && safeText(ch) === '?') out.add(ch)
  return [...out]
}

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

type Doc = import('jspdf').jsPDF

class Page {
  y = MARGIN
  readonly doc: Doc
  readonly width: number
  readonly height: number
  constructor(doc: Doc, page: 'a4' | 'letter') {
    this.doc = doc
    ;[this.width, this.height] = SIZES[page]
  }
  get content() {
    return this.width - MARGIN * 2
  }
  room(mm: number) {
    if (this.y + mm > this.height - MARGIN) {
      this.doc.addPage()
      this.y = MARGIN
    }
  }
  font(size: number, style: 'normal' | 'bold' = 'normal', colour = '#1f1f1f') {
    this.doc.setFont('helvetica', style)
    this.doc.setFontSize(size)
    this.doc.setTextColor(...rgb(colour))
  }
  lines(text: string, width: number): string[] {
    return this.doc.splitTextToSize(safeText(text), width) as string[]
  }
  /** Wrapped text at x, moving down; returns the height used. */
  write(
    text: string,
    size: number,
    opts: {
      x?: number
      width?: number
      style?: 'normal' | 'bold'
      colour?: string
      gap?: number
    } = {},
  ) {
    const x = opts.x ?? MARGIN
    const width = opts.width ?? this.content - (x - MARGIN)
    this.font(size, opts.style, opts.colour)
    const lineH = size * PT * 1.4
    for (const line of this.lines(text, width)) {
      this.room(lineH)
      this.doc.text(line, x, this.y + size * PT)
      this.y += lineH
    }
    this.y += opts.gap ?? 0
  }
  rule(colour: string, weight: number) {
    this.doc.setDrawColor(...rgb(colour))
    this.doc.setLineWidth(weight)
    this.doc.line(MARGIN, this.y, this.width - MARGIN, this.y)
  }
}

async function newDoc(page: 'a4' | 'letter'): Promise<Page> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: page === 'a4' ? 'a4' : 'letter' })
  return new Page(doc, page)
}

function imageType(dataUrl: string): 'PNG' | 'JPEG' | null {
  if (dataUrl.startsWith('data:image/png')) return 'PNG'
  if (dataUrl.startsWith('data:image/jpeg')) return 'JPEG'
  return null
}

/** The CV as a PDF file. */
export async function cvPdf(
  layout: CvLayout,
  cv: Pick<Cv, 'theme' | 'page'>,
  title: string,
): Promise<Uint8Array> {
  const p = await newDoc(cv.page)
  const { accent, rule } = CV_THEME_COLOURS[cv.theme]
  p.doc.setProperties({ title, creator: 'GamHub Jobs in GamHub WorkSim' })

  // Header: photo, name, title, contact row, then a rule in the accent colour.
  const photoType = layout.photo ? imageType(layout.photo) : null
  const photoSize = 26
  const textX = photoType ? MARGIN + photoSize + 6 : MARGIN
  const top = p.y
  if (photoType)
    p.doc.addImage(layout.photo, photoType, MARGIN, top, photoSize, photoSize)
  if (layout.name)
    p.write(layout.name, 24, { x: textX, style: 'bold', colour: accent, gap: 1 })
  if (layout.title)
    p.write(layout.title, 12.5, { x: textX, style: 'bold', colour: '#333333', gap: 1.5 })
  if (layout.contacts.length)
    p.write(layout.contacts.join('  |  '), 9.5, { x: textX, colour: '#555555' })
  if (photoType) p.y = Math.max(p.y, top + photoSize)
  p.y += 3
  p.rule(accent, 0.6)
  p.y += 6

  for (const part of layout.parts) {
    // Keep a heading with the start of its section.
    p.room(16)
    p.write(part.title.toUpperCase(), 10.5, { style: 'bold', colour: accent })
    p.y += 0.5
    p.rule(rule, 0.25)
    p.y += 3
    for (const block of part.blocks) {
      switch (block.kind) {
        case 'text':
          p.write(block.text, 10.5, { gap: 1.5 })
          break
        case 'entry': {
          p.room(10)
          p.font(9.5, 'normal', '#555555')
          const dateW = block.date
            ? Math.min(55, p.doc.getTextWidth(safeText(block.date)) + 4)
            : 0
          const startY = p.y
          if (block.date) {
            p.doc.text(safeText(block.date), p.width - MARGIN, p.y + 11 * PT, {
              align: 'right',
            })
          }
          p.write(block.title, 11, {
            style: 'bold',
            colour: '#111111',
            width: p.content - dateW,
          })
          if (p.y === startY) p.y += 4
          if (block.sub) p.write(block.sub, 10.5, { style: 'bold', colour: '#444444' })
          if (block.meta) p.write(block.meta, 10, { colour: '#444444' })
          for (const b of block.bullets) {
            p.room(5)
            p.font(10.5)
            p.doc.text('•', MARGIN + 1.5, p.y + 10.5 * PT)
            p.write(b, 10.5, { x: MARGIN + 6 })
          }
          if (block.link)
            p.write(block.link.replace(/^https?:\/\//, ''), 9.5, { colour: rule })
          p.y += 2.5
          break
        }
        case 'grid': {
          const cols = 3
          const colW = p.content / cols
          for (let i = 0; i < block.items.length; i += cols) {
            p.room(6)
            const rowY = p.y
            let bottom = rowY
            block.items.slice(i, i + cols).forEach((item, c) => {
              p.y = rowY
              const x = MARGIN + c * colW
              p.font(10.5)
              p.doc.text('•', x + 1.5, p.y + 10.5 * PT)
              p.write(item, 10.5, { x: x + 6, width: colW - 8 })
              bottom = Math.max(bottom, p.y)
            })
            p.y = bottom + 0.5
          }
          p.y += 1.5
          break
        }
        case 'refs':
          for (const r of block.refs) {
            p.room(14)
            p.write(r.name, 10.5, { style: 'bold', colour: '#111111' })
            if (r.role) p.write(r.role, 10, { colour: '#444444' })
            if (r.contact) p.write(r.contact, 10, { colour: '#555555' })
            p.y += 2
          }
          break
      }
    }
    p.y += 3
  }
  return new Uint8Array(p.doc.output('arraybuffer'))
}

/** The cover letter as a PDF file. */
export async function letterPdf(
  layout: LetterLayout,
  letter: Pick<Letter, 'theme' | 'page'>,
  title: string,
): Promise<Uint8Array> {
  const p = await newDoc(letter.page)
  const theme = LETTER_THEMES[letter.theme]
  p.doc.setProperties({ title, creator: 'GamHub Jobs in GamHub WorkSim' })

  // Header bar in the theme's colours.
  const barH = 30
  p.doc.setFillColor(...rgb(theme.bar))
  p.doc.rect(0, 0, p.width, barH, 'F')
  p.y = 9
  p.write(layout.name, 20, { style: 'bold', colour: theme.barText })
  p.write(layout.title, 11, { colour: theme.barText })
  if (layout.contacts.length)
    p.write(layout.contacts.join('   ·   '), 9, { colour: theme.barText })
  p.y = Math.max(p.y, barH) + 10

  p.write(layout.date, 10.5, { colour: '#555555', gap: 5 })
  layout.recipient.forEach((line, i) =>
    p.write(line, 10.5, { style: i === 0 ? 'bold' : 'normal' }),
  )
  if (layout.recipient.length) p.y += 5
  p.write(layout.subject, 11, { style: 'bold', colour: theme.accent, gap: 5 })
  p.write(layout.salutation, 10.5, { gap: 3 })
  for (const para of layout.paragraphs) p.write(para, 10.5, { gap: 3.5 })
  p.y += 2
  p.write(layout.closing, 10.5, { gap: 8 })
  p.write(layout.name, 11, { style: 'bold', colour: theme.accent })
  if (layout.title !== 'Professional Title')
    p.write(layout.title, 10, { colour: '#555555' })
  return new Uint8Array(p.doc.output('arraybuffer'))
}
