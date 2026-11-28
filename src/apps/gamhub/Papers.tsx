/**
 * The CV and the cover letter on paper, as GamHub Jobs shows them. Styles
 * are written on each element, so the same page can be printed exactly as
 * it looks (see print.ts).
 */
import type { CSSProperties } from 'react'
import type { CvLayout } from '../../recruit/cv'
import { LETTER_THEMES, type LetterLayout } from '../../recruit/letter'
import { CV_THEME_COLOURS } from '../../recruit/pdf'
import type { Cv, Letter } from '../../recruit/schema'

const paper = (page: 'a4' | 'letter'): CSSProperties => ({
  width: '100%',
  maxWidth: page === 'a4' ? 794 : 816,
  minHeight: page === 'a4' ? 1123 : 1056,
  margin: '0 auto',
  background: '#fff',
  color: '#1f1f1f',
  fontFamily: "Arial, 'Helvetica Neue', Helvetica, sans-serif",
  lineHeight: 1.45,
  boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
  borderRadius: 4,
  overflow: 'hidden',
})

export function CvPaper({
  layout,
  cv,
}: {
  layout: CvLayout
  cv: Pick<Cv, 'theme' | 'page'>
}) {
  const { accent, rule } = CV_THEME_COLOURS[cv.theme]
  const empty = !layout.name && !layout.title && !layout.parts.length
  return (
    <div style={paper(cv.page)} data-testid="cv-paper" data-theme={cv.theme}>
      {empty ? (
        <div style={{ padding: 48, textAlign: 'center', color: '#555' }}>
          <p style={{ fontWeight: 700, fontSize: 18 }}>Your CV is empty</p>
          <p>
            Add your details and they will appear here in a professional, ATS-friendly
            layout.
          </p>
        </div>
      ) : (
        <>
          <header style={{ padding: '36px 48px 0' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                paddingBottom: 14,
                borderBottom: `2px solid ${accent}`,
              }}
            >
              {layout.photo && (
                <img
                  src={layout.photo}
                  alt=""
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: '50%',
                    objectFit: 'cover',
                    border: '1px solid #d9d9d9',
                  }}
                />
              )}
              <div style={{ minWidth: 0 }}>
                {layout.name && (
                  <h1
                    style={{
                      margin: 0,
                      fontSize: 28,
                      fontWeight: 700,
                      lineHeight: 1.15,
                      color: accent,
                    }}
                  >
                    {layout.name}
                  </h1>
                )}
                {layout.title && (
                  <div
                    style={{
                      fontSize: 14.5,
                      fontWeight: 600,
                      color: '#333',
                      margin: '4px 0 8px',
                    }}
                  >
                    {layout.title}
                  </div>
                )}
                {layout.contacts.length > 0 && (
                  <div style={{ fontSize: 11.5, color: '#555' }}>
                    {layout.contacts.join('  |  ')}
                  </div>
                )}
              </div>
            </div>
          </header>
          <div style={{ padding: '18px 48px 36px' }}>
            {layout.parts.map((part) => (
              <section
                key={part.id}
                style={{ marginBottom: 16, breakInside: 'avoid-page' }}
                data-section={part.id}
              >
                <h2
                  style={{
                    margin: '0 0 8px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: accent,
                    borderBottom: `1px solid ${rule}`,
                    paddingBottom: 3,
                  }}
                >
                  {part.title}
                </h2>
                {part.blocks.map((b, i) => {
                  switch (b.kind) {
                    case 'text':
                      return (
                        <p
                          key={i}
                          style={{ margin: '0 0 6px', fontSize: 12.5, lineHeight: 1.55 }}
                        >
                          {b.text}
                        </p>
                      )
                    case 'grid':
                      return (
                        <ul
                          key={i}
                          style={{
                            margin: 0,
                            paddingLeft: 18,
                            columns: 3,
                            columnGap: 28,
                            fontSize: 12.5,
                          }}
                        >
                          {b.items.map((s) => (
                            <li key={s} style={{ marginBottom: 4, breakInside: 'avoid' }}>
                              {s}
                            </li>
                          ))}
                        </ul>
                      )
                    case 'refs':
                      return (
                        <div
                          key={i}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: 12,
                          }}
                        >
                          {b.refs.map((r) => (
                            <div key={r.name} style={{ fontSize: 12 }}>
                              <div style={{ fontWeight: 700 }}>{r.name}</div>
                              {r.role && <div style={{ color: '#444' }}>{r.role}</div>}
                              {r.contact && (
                                <div style={{ color: '#555' }}>{r.contact}</div>
                              )}
                            </div>
                          ))}
                        </div>
                      )
                    case 'entry':
                      return (
                        <div key={i} style={{ marginBottom: 10 }}>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'baseline',
                              gap: 14,
                            }}
                          >
                            <div
                              style={{ fontSize: 13.5, fontWeight: 700, color: '#111' }}
                            >
                              {b.title}
                            </div>
                            {b.date && (
                              <div
                                style={{
                                  fontSize: 11.5,
                                  color: '#555',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {b.date}
                              </div>
                            )}
                          </div>
                          {b.sub && (
                            <div
                              style={{ fontSize: 12.5, fontWeight: 600, color: '#444' }}
                            >
                              {b.sub}
                            </div>
                          )}
                          {b.meta && (
                            <div style={{ fontSize: 12, color: '#444', marginTop: 2 }}>
                              {b.meta}
                            </div>
                          )}
                          {b.bullets.length > 0 && (
                            <ul
                              style={{
                                margin: '4px 0 0',
                                paddingLeft: 18,
                                fontSize: 12.5,
                              }}
                            >
                              {b.bullets.map((x, k) => (
                                <li key={k} style={{ marginBottom: 2 }}>
                                  {x}
                                </li>
                              ))}
                            </ul>
                          )}
                          {b.link && (
                            <div style={{ fontSize: 11.5, marginTop: 3, color: rule }}>
                              {b.link.replace(/^https?:\/\//, '')}
                            </div>
                          )}
                        </div>
                      )
                  }
                })}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

export function LetterPaper({
  layout,
  letter,
}: {
  layout: LetterLayout
  letter: Pick<Letter, 'theme' | 'page'>
}) {
  const theme = LETTER_THEMES[letter.theme]
  const p: CSSProperties = { margin: '0 0 12px', fontSize: 13, lineHeight: 1.6 }
  return (
    <div style={paper(letter.page)} data-testid="letter-paper" data-theme={letter.theme}>
      <header
        style={{ background: theme.bar, color: theme.barText, padding: '28px 48px' }}
      >
        <div style={{ fontSize: 24, fontWeight: 700 }}>{layout.name}</div>
        <div style={{ fontSize: 13.5, opacity: 0.9 }}>{layout.title}</div>
        {layout.contacts.length > 0 && (
          <div style={{ fontSize: 11.5, marginTop: 6 }}>
            {layout.contacts.join('   ·   ')}
          </div>
        )}
      </header>
      <div style={{ padding: '32px 48px 48px' }}>
        <p style={{ ...p, color: '#555' }}>{layout.date}</p>
        {layout.recipient.length > 0 && (
          <div style={{ marginBottom: 16, fontSize: 13 }}>
            {layout.recipient.map((line, i) => (
              <div key={i} style={{ fontWeight: i === 0 ? 700 : 400 }}>
                {line}
              </div>
            ))}
          </div>
        )}
        <p style={{ ...p, fontWeight: 700, color: theme.accent }}>{layout.subject}</p>
        <p style={p}>{layout.salutation}</p>
        {layout.paragraphs.map((para, i) => (
          <p key={i} style={p} data-testid="letter-paragraph">
            {para}
          </p>
        ))}
        <p style={{ ...p, marginTop: 20 }}>{layout.closing}</p>
        <p
          style={{
            margin: '28px 0 0',
            fontSize: 14,
            fontWeight: 700,
            color: theme.accent,
          }}
        >
          {layout.name}
        </p>
        {layout.title !== 'Professional Title' && (
          <p style={{ margin: 0, fontSize: 12, color: '#555' }}>{layout.title}</p>
        )}
      </div>
    </div>
  )
}
