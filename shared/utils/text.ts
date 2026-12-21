const NAMED: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
}

/** WordPress returns text with entities (&#8217; &amp;). Turn them back into plain text. */
export const decodeText = (s: string) =>
    s
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
        .replace(/&([a-z]+);/gi, (m, name) => NAMED[name.toLowerCase()] ?? m)

/** HTML -> plain text for meta descriptions. Only ever used in escaped meta tags, never rendered as HTML. */
export const htmlToText = (html: string | null | undefined, max = 160) => {
    const text = decodeText((html ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
    return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}