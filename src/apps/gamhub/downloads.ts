/** Saving a CV or cover letter as a PDF file on the player's computer. */
import { downloadFile } from '../../lib/download'
import { cvLayout, type Practice } from '../../recruit/cv'
import { letterLayout } from '../../recruit/letter'
import { cvPdf, letterPdf } from '../../recruit/pdf'
import type { Cv, Letter } from '../../recruit/schema'

const fileName = (title: string, fallback: string) =>
  `${title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || fallback}.pdf`

export async function downloadCv(cv: Cv, practice: Practice | null, title: string) {
  const bytes = await cvPdf(cvLayout(cv, practice), cv, title)
  downloadFile(fileName(title, 'CV'), bytes, 'application/pdf')
}

export async function downloadLetter(letter: Letter, title: string) {
  const bytes = await letterPdf(letterLayout(letter), letter, title)
  downloadFile(fileName(title, 'Cover letter'), bytes, 'application/pdf')
}
