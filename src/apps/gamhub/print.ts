/**
 * Printing a CV or letter from the browser ("Print / Save as PDF"): the page
 * is copied, exactly as shown, into a hidden frame and printed from there.
 * The browser's own fonts are used, so every alphabet prints correctly.
 */
export function printPaper(
  element: HTMLElement,
  title: string,
  page: 'a4' | 'letter',
): void {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.position = 'fixed'
  frame.style.width = '0'
  frame.style.height = '0'
  frame.style.border = '0'
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc) {
    frame.remove()
    return
  }
  doc.open()
  doc.write(
    '<!doctype html><html><head><meta charset="utf-8"><title></title></head><body></body></html>',
  )
  doc.close()
  doc.title = title
  const style = doc.createElement('style')
  style.textContent = `@page { size: ${page === 'a4' ? 'A4' : 'letter'}; margin: 0 }
body { margin: 0 } body > div { box-shadow: none !important; border-radius: 0 !important; max-width: none !important }`
  doc.head.appendChild(style)
  doc.body.appendChild(doc.importNode(element, true))
  const win = frame.contentWindow
  const done = () => setTimeout(() => frame.remove(), 1000)
  if (!win) {
    done()
    return
  }
  win.addEventListener('afterprint', done, { once: true })
  win.focus()
  win.print()
  // Some browsers do not report the end of printing.
  setTimeout(() => frame.remove(), 60_000)
}
