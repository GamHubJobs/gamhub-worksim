/**
 * Pictures the player adds (a company logo, a profile photo): only ordinary
 * images (PNG, JPEG, WebP, GIF) up to 5 MB are accepted. The game draws each
 * one again as a small new image, so nothing else in the original file (a
 * script, hidden data, location details) is ever kept. SVG is not accepted,
 * because it can contain scripts.
 */

export const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
export const MAX_PICTURE_BYTES = 5 * 1024 * 1024

export class PictureError extends Error {}

/** Why a file cannot be used, or null if it can. */
export function pictureProblem(file: Pick<File, 'type' | 'size'>): string | null {
  if (!PICTURE_TYPES.includes(file.type))
    return 'Choose a PNG, JPEG, WebP or GIF picture.'
  if (file.size > MAX_PICTURE_BYTES) return 'Choose a picture smaller than 5 MB.'
  if (file.size === 0) return 'That file is empty.'
  return null
}

/** The size to draw a picture at, so its longer side is at most `max`. */
export function fitWithin(width: number, height: number, max: number): [number, number] {
  const scale = Math.min(1, max / Math.max(width, height, 1))
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))]
}

/**
 * Reads a picture and returns it re-drawn, at most `max` pixels on its longer
 * side: PNG for logos (they may be transparent), JPEG for photos.
 */
export async function readPicture(
  file: File,
  kind: 'logo' | 'photo',
  max = kind === 'logo' ? 256 : 320,
): Promise<string> {
  const problem = pictureProblem(file)
  if (problem) throw new PictureError(problem)
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new PictureError('That picture could not be read. Try another file.')
  }
  const [w, h] = fitWithin(bitmap.width, bitmap.height, max)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new PictureError('This browser cannot prepare pictures.')
  if (kind === 'photo') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, h)
  }
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  const url =
    kind === 'logo' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85)
  if (url.length > 400_000)
    throw new PictureError('That picture is too detailed. Try a smaller one.')
  return url
}
