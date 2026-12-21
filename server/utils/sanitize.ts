import sanitizeHtml from 'sanitize-html'

/** Allow-list HTML cleaner for block-editor content and ACF WYSIWYG fields. */
export const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'figure', 'figcaption', 'h1', 'h2'],
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel'],
      img: ['src', 'srcset', 'sizes', 'alt', 'width', 'height', 'loading'],
      '*': ['class'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['https'] },
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }) },
  })

const NAMED: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
}

/** WordPress returns titles with entities (&#8217; &amp;). Turn them back into plain text for {{ }}. */
export const decodeText = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => NAMED[name.toLowerCase()] ?? m)

export interface Shape {
  /** Keys whose value is HTML. Sanitised. The ONLY fields the frontend may render with <SafeHtml>. */
  html: string[]
  /** Keys whose value is plain text that WordPress entity-encoded. Decoded. */
  text?: string[]
}

/** Walk a response once and make every declared field safe for its use. */
export function shapeContent<T>(value: T, shape: Shape): T {
  if (Array.isArray(value)) return value.map((v) => shapeContent(v, shape)) as T
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => {
        if (typeof v === 'string' && shape.html.includes(k)) return [k, cleanHtml(v)]
        if (typeof v === 'string' && shape.text?.includes(k)) return [k, decodeText(v)]
        return [k, shapeContent(v, shape)]
      }),
    ) as T
  }
  return value
}
